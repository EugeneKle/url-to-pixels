export const CHUNKS = ['Встреча', 'не', 'в пятницу,', 'а', 'в понедельник', 'в 10:00', 'у входа']

export const ONE_WAY_MS = 40
export const SEND_GAP_MS = 10
export const JITTER_MS = 40
/** Linux never waits less than 200 ms before resending */
export const RTO_MS = 200
const MAX_ATTEMPTS = 8

export type Random = () => number

/** mulberry32: tiny seeded PRNG so a run can be reproduced */
export function createRandom(seed: number): Random {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface Arrival {
  index: number
  at: number
}

export interface UdpResult {
  /** sorted by arrival time — the order the application sees */
  arrivals: Arrival[]
  lost: number[]
  doneAt: number
}

export function simulateUdp(count: number, loss: number, random: Random): UdpResult {
  const arrivals: Arrival[] = []
  const lost: number[] = []
  for (let index = 0; index < count; index += 1) {
    if (random() < loss) {
      lost.push(index)
      continue
    }
    arrivals.push({ index, at: index * SEND_GAP_MS + ONE_WAY_MS + Math.round(random() * JITTER_MS) })
  }
  arrivals.sort((a, b) => a.at - b.at)
  return { arrivals, lost, doneAt: arrivals.at(-1)?.at ?? 0 }
}

export function countOutOfOrder(arrivals: Arrival[]): number {
  let highest = -1
  let count = 0
  for (const arrival of arrivals) {
    if (arrival.index < highest) count += 1
    highest = Math.max(highest, arrival.index)
  }
  return count
}

export interface TcpDelivery {
  index: number
  arrivedAt: number
  /** when the application gets it: never before the previous chunk */
  deliveredAt: number
  attempts: number
}

export interface TcpResult {
  handshakeMs: number
  deliveries: TcpDelivery[]
  retransmissions: number
  doneAt: number
}

/** Simplified: handshake never lost, resend after a timeout that doubles each time. */
export function simulateTcp(count: number, loss: number, random: Random): TcpResult {
  const handshakeMs = 2 * ONE_WAY_MS
  const deliveries: TcpDelivery[] = []
  let previous = 0
  let retransmissions = 0
  for (let index = 0; index < count; index += 1) {
    let sentAt = handshakeMs + index * SEND_GAP_MS
    let attempts = 1
    while (attempts < MAX_ATTEMPTS && random() < loss) {
      sentAt += RTO_MS * 2 ** (attempts - 1)
      attempts += 1
    }
    retransmissions += attempts - 1
    const arrivedAt = sentAt + ONE_WAY_MS + Math.round(random() * JITTER_MS)
    const deliveredAt = Math.max(arrivedAt, previous)
    previous = deliveredAt
    deliveries.push({ index, arrivedAt, deliveredAt, attempts })
  }
  return { handshakeMs, deliveries, retransmissions, doneAt: previous }
}
