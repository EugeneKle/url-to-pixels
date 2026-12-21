export type CacheLayer = 'browser' | 'os' | 'resolver'
export type AnswerSource = CacheLayer | 'authoritative'

export interface CacheEntry {
  ip: string
  expiresAt: number
  /** full TTL of the record in ms, for the progress bar */
  ttlMs: number
}

export type Caches = Record<CacheLayer, CacheEntry | null>

export interface Lookup {
  source: AnswerSource
  ip: string
  costMs: number
  caches: Caches
}

export const CACHE_LAYERS: readonly CacheLayer[] = ['browser', 'os', 'resolver']

/** rough, typical numbers — for the order of magnitude only */
export const COST_MS: Record<AnswerSource, number> = { browser: 0, os: 1, resolver: 20, authoritative: 80 }

export const EMPTY_CACHES: Caches = { browser: null, os: null, resolver: null }

export function liveEntry(entry: CacheEntry | null, now: number): CacheEntry | null {
  return entry && entry.expiresAt > now ? entry : null
}

export function secondsLeft(entry: CacheEntry | null, now: number): number {
  return entry ? Math.max(0, Math.ceil((entry.expiresAt - now) / 1000)) : 0
}

// downstream caches keep the answer only for the TTL that is left, so every layer expires together
export function lookup(caches: Caches, now: number, authoritativeIp: string, ttlMs: number): Lookup {
  for (const [index, layer] of CACHE_LAYERS.entries()) {
    const entry = liveEntry(caches[layer], now)
    if (!entry) continue
    const next = { ...caches }
    for (const upper of CACHE_LAYERS.slice(0, index)) next[upper] = entry
    return { source: layer, ip: entry.ip, costMs: COST_MS[layer], caches: next }
  }
  const fresh: CacheEntry = { ip: authoritativeIp, expiresAt: now + ttlMs, ttlMs }
  return {
    source: 'authoritative',
    ip: authoritativeIp,
    costMs: COST_MS.authoritative,
    caches: { browser: fresh, os: fresh, resolver: fresh },
  }
}

export function clearLayers(caches: Caches, layers: readonly CacheLayer[]): Caches {
  const next = { ...caches }
  for (const layer of layers) next[layer] = null
  return next
}
