export interface Place {
  label: string
  rttMs: number
}

export const PLACES: Place[] = [
  { label: 'Тот же город', rttMs: 5 },
  { label: 'Соседняя страна', rttMs: 30 },
  { label: 'Другой континент', rttMs: 120 },
  { label: 'Другой край Земли', rttMs: 280 },
]

export interface Phase {
  id: 'tcp' | 'tls' | 'request'
  label: string
  ms: number
  /** theme color name */
  color: string
}

export interface Timeline {
  phases: Phase[]
  /** when the first byte of the request can leave */
  requestLeavesAt: number
  /** when the first byte of the response arrives, server think time ignored */
  firstByteAt: number
}

export function buildTimeline(rttMs: number, reuse: boolean, tls: boolean): Timeline {
  const phases: Phase[] = []
  if (!reuse) phases.push({ id: 'tcp', label: 'TCP-рукопожатие', ms: rttMs, color: 'phase-transport' })
  if (!reuse && tls) phases.push({ id: 'tls', label: 'TLS 1.3', ms: rttMs, color: 'phase-security' })
  const requestLeavesAt = phases.reduce((sum, phase) => sum + phase.ms, 0)
  phases.push({ id: 'request', label: 'Запрос и первый байт ответа', ms: rttMs, color: 'phase-http' })
  return { phases, requestLeavesAt, firstByteAt: requestLeavesAt + rttMs }
}
