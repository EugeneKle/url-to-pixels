export interface RouteNode {
  label: string
  address: string
  router: boolean
  /** sample round-trip time for the traceroute table */
  rttMs: number
}

export const ROUTE: RouteNode[] = [
  { label: 'Твой ноутбук', address: '192.168.0.12', router: false, rttMs: 0 },
  { label: 'Домашний роутер', address: '192.168.0.1', router: true, rttMs: 1 },
  { label: 'Роутер провайдера', address: '198.51.100.1', router: true, rttMs: 8 },
  { label: 'Магистраль', address: '198.51.100.77', router: true, rttMs: 16 },
  { label: 'Роутер дата-центра', address: '203.0.113.1', router: true, rttMs: 24 },
  { label: 'Сервер сайта', address: '203.0.113.10', router: false, rttMs: 25 },
]

export interface HopResult {
  /** index in ROUTE */
  node: number
  ttlIn: number
  ttlOut: number
  dropped: boolean
}

export interface SendResult {
  hops: HopResult[]
  delivered: boolean
  arrivalTtl: number
}

/** Every router decrements TTL; at zero the packet is dropped. The destination host does not decrement. */
export function sendPacket(routerCount: number, ttl: number): SendResult {
  const hops: HopResult[] = []
  let current = ttl
  for (let index = 1; index <= routerCount; index += 1) {
    const ttlOut = Math.max(current - 1, 0)
    const dropped = ttlOut === 0
    hops.push({ node: index, ttlIn: current, ttlOut, dropped })
    if (dropped) return { hops, delivered: false, arrivalTtl: 0 }
    current = ttlOut
  }
  return { hops, delivered: true, arrivalTtl: current }
}

export interface TraceLine {
  ttl: number
  /** index in ROUTE of whoever answered */
  node: number
}

export function traceroute(routerCount: number): TraceLine[] {
  const lines: TraceLine[] = []
  for (let ttl = 1; ttl <= routerCount + 1; ttl += 1) {
    const result = sendPacket(routerCount, ttl)
    lines.push({ ttl, node: result.delivered ? routerCount + 1 : (result.hops.at(-1)?.node ?? 0) })
  }
  return lines
}
