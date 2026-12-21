export type Protocol = 'h1' | 'h2' | 'h3'

export type SegmentKind = 'setup' | 'queue' | 'wait' | 'download' | 'stall'

export interface Segment {
  kind: SegmentKind
  start: number
  end: number
}

export interface RaceResource {
  name: string
  kb: number
}

export interface RaceRow {
  name: string
  segments: Segment[]
  end: number
  /** the packet of this file is the one that got lost */
  lost: boolean
}

export interface RaceResult {
  protocol: Protocol
  rows: RaceRow[]
  total: number
  connections: number
}

export interface RaceOptions {
  rtt: number
  loss: boolean
}

/** ~5 Mbit/s per connection; competition for the link is not modelled */
export const MS_PER_KB = 1.5
export const H1_MAX_CONNECTIONS = 6
export const LOSS_VICTIM = 'app.js'
/** the lost packet sits a quarter of the way into the victim's download */
const LOSS_POSITION = 0.25

export const HTML: RaceResource = { name: 'index.html', kb: 30 }

export const SUBRESOURCES: RaceResource[] = [
  { name: 'style.css', kb: 40 },
  { name: 'app.js', kb: 120 },
  { name: 'vendor.js', kb: 90 },
  { name: 'font.woff2', kb: 35 },
  { name: 'logo.svg', kb: 5 },
  { name: 'hero.jpg', kb: 150 },
  { name: 'photo-1.jpg', kb: 60 },
  { name: 'photo-2.jpg', kb: 60 },
  { name: 'photo-3.jpg', kb: 60 },
  { name: 'cart.svg', kb: 4 },
  { name: 'user.svg', kb: 4 },
  { name: 'search.svg', kb: 4 },
  { name: 'analytics.js', kb: 25 },
  { name: 'products.json', kb: 20 },
]

/** TCP + TLS 1.3 = 2 RTT, QUIC = 1 RTT */
export function setupRoundTrips(protocol: Protocol): number {
  return protocol === 'h3' ? 1 : 2
}

function request(start: number, kb: number, rtt: number): Segment[] {
  const firstByte = start + rtt
  return [
    { kind: 'wait', start, end: firstByte },
    { kind: 'download', start: firstByte, end: firstByte + kb * MS_PER_KB },
  ]
}

function endOf(segments: Segment[]): number {
  return segments.reduce((max, segment) => Math.max(max, segment.end), 0)
}

function lossMoment(segments: Segment[]): number {
  const download = segments.find((segment) => segment.kind === 'download')
  if (!download) return endOf(segments)
  return download.start + (download.end - download.start) * LOSS_POSITION
}

/** Everything after `at` waits `duration` ms: nothing on this row is delivered meanwhile. */
export function insertStall(segments: Segment[], at: number, duration: number): Segment[] {
  if (endOf(segments) <= at) return segments
  const result: Segment[] = []
  let inserted = false
  for (const segment of segments) {
    if (segment.end <= at) {
      result.push(segment)
    } else if (segment.start >= at) {
      if (!inserted) {
        result.push({ kind: 'stall', start: at, end: at + duration })
        inserted = true
      }
      result.push({ ...segment, start: segment.start + duration, end: segment.end + duration })
    } else {
      result.push(
        { kind: segment.kind, start: segment.start, end: at },
        { kind: 'stall', start: at, end: at + duration },
        { kind: segment.kind, start: at + duration, end: segment.end + duration },
      )
      inserted = true
    }
  }
  return result
}

function row(name: string, segments: Segment[], lost = false): RaceRow {
  return { name, segments, end: endOf(segments), lost }
}

function simulateHttp1(htmlEnd: number, setup: number, options: RaceOptions): RaceRow[] {
  const connections = Array.from({ length: H1_MAX_CONNECTIONS }, (_, index) => ({
    freeAt: index === 0 ? htmlEnd : htmlEnd + setup,
    fresh: index !== 0,
  }))
  return SUBRESOURCES.map((resource) => {
    const connection = connections.reduce((best, item) => (item.freeAt < best.freeAt ? item : best))
    const start = Math.max(htmlEnd, connection.freeAt)
    let segments: Segment[] = []
    if (connection.fresh) segments.push({ kind: 'setup', start: htmlEnd, end: start })
    else if (start > htmlEnd) segments.push({ kind: 'queue', start: htmlEnd, end: start })
    connection.fresh = false
    segments.push(...request(start, resource.kb, options.rtt))
    const lost = options.loss && resource.name === LOSS_VICTIM
    if (lost) segments = insertStall(segments, lossMoment(segments), options.rtt)
    const result = row(resource.name, segments, lost)
    connection.freeAt = result.end
    return result
  })
}

function simulateMultiplexed(protocol: Protocol, htmlEnd: number, options: RaceOptions): RaceRow[] {
  const rows = SUBRESOURCES.map((resource) => row(resource.name, request(htmlEnd, resource.kb, options.rtt)))
  if (!options.loss) return rows
  const victim = rows.find((item) => item.name === LOSS_VICTIM)
  if (!victim) return rows
  const at = lossMoment(victim.segments)
  return rows.map((item) => {
    const isVictim = item === victim
    // TCP delivers bytes strictly in order, so on h2 every unfinished stream waits for the resend
    if (protocol === 'h2' || isVictim) return row(item.name, insertStall(item.segments, at, options.rtt), isVictim)
    return item
  })
}

/** A deliberately simple, deterministic model of one page load — not a measurement. */
export function simulateRace(protocol: Protocol, options: RaceOptions): RaceResult {
  const setup = setupRoundTrips(protocol) * options.rtt
  const htmlRow = row(HTML.name, [{ kind: 'setup', start: 0, end: setup }, ...request(setup, HTML.kb, options.rtt)])
  const subresources =
    protocol === 'h1'
      ? simulateHttp1(htmlRow.end, setup, options)
      : simulateMultiplexed(protocol, htmlRow.end, options)
  const rows = [htmlRow, ...subresources]
  return {
    protocol,
    rows,
    total: Math.max(...rows.map((item) => item.end)),
    connections: protocol === 'h1' ? Math.min(H1_MAX_CONNECTIONS, SUBRESOURCES.length) : 1,
  }
}
