export type FetchMethod = 'GET' | 'HEAD'
export type FetchCacheMode = 'default' | 'no-store' | 'reload' | 'no-cache' | 'force-cache'

export const cacheModes: { value: FetchCacheMode; title: string; hint: string }[] = [
  { value: 'default', title: 'default', hint: 'как обычно: свежая копия берётся из кэша без сети, устаревшая — проверяется у сервера' },
  { value: 'no-store', title: 'no-store', hint: 'мимо кэша: не читает его и ничего туда не записывает' },
  { value: 'reload', title: 'reload', hint: 'всегда идёт в сеть, а ответ записывает в кэш' },
  { value: 'no-cache', title: 'no-cache', hint: 'всегда спрашивает сервер; если копия не изменилась, придёт 304, а JS всё равно увидит 200' },
  { value: 'force-cache', title: 'force-cache', hint: 'берёт копию из кэша, даже устаревшую; в сеть — только если копии нет' },
]

/** headers JS may read on any CORS response without Access-Control-Expose-Headers */
export const corsSafelistedResponseHeaders = [
  'cache-control',
  'content-language',
  'content-length',
  'content-type',
  'expires',
  'last-modified',
  'pragma',
]

export interface FetchSuccess {
  ok: true
  url: string
  status: number
  statusText: string
  type: ResponseType
  redirected: boolean
  headers: [string, string][]
  bodySize: number
  duration: number
  timing: PerformanceResourceTiming | null
  crossOrigin: boolean
}

export interface FetchFailure {
  ok: false
  url: string
  duration: number
  reason: 'cors' | 'too-large' | 'network' | 'timeout'
  message: string
  crossOrigin: boolean
}

export type FetchOutcome = FetchSuccess | FetchFailure

/** Relative paths resolve against the document, so presets work under a GitHub Pages sub-path and in dev. */
export function resolveLabUrl(input: string): URL | null {
  try {
    if (!input.trim()) return null
    const url = new URL(input.trim(), document.baseURI)
    const localPreview = url.protocol === 'http:' && url.origin === location.origin
    if ((!localPreview && url.protocol !== 'https:') || url.username || url.password) return null
    return url
  } catch {
    return null
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Observers see entries even when the Resource Timing buffer (250 by default) is already full. */
function observeResources(): { entries: PerformanceResourceTiming[]; stop: () => void } {
  const entries: PerformanceResourceTiming[] = []
  if (typeof PerformanceObserver !== 'function') return { entries, stop: () => {} }
  const observer = new PerformanceObserver((list) => {
    entries.push(...(list.getEntries() as PerformanceResourceTiming[]))
  })
  try {
    observer.observe({ type: 'resource' })
  } catch {
    return { entries, stop: () => {} }
  }
  return { entries, stop: () => observer.disconnect() }
}

async function findTimingEntry(
  urls: string[],
  since: number,
  observed: PerformanceResourceTiming[],
): Promise<PerformanceResourceTiming | null> {
  // the entry is queued after the body finishes, sometimes a tick later
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const seen = observed.filter((entry) => urls.includes(entry.name) && entry.startTime >= since - 1).pop()
    if (seen) return seen
    for (const url of urls) {
      const entries = performance.getEntriesByName(url, 'resource') as PerformanceResourceTiming[]
      const match = entries.filter((entry) => entry.startTime >= since - 1).pop()
      if (match) return match
    }
    await wait(50)
  }
  return null
}

const TIMEOUT_MS = 15000
export const MAX_BODY_MIB = 5
const MAX_BODY_BYTES = MAX_BODY_MIB * 1024 * 1024

// Count decoded bytes even for compressed responses or streams without Content-Length.
async function measureBody(response: Response, controller: AbortController): Promise<number | null> {
  if (!response.body) return 0
  const reader = response.body.getReader()
  let bytes = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) return bytes
      bytes += value.byteLength
      if (bytes > MAX_BODY_BYTES) {
        controller.abort()
        return null
      }
    }
  } finally {
    reader.releaseLock()
  }
}

export async function runFetch(url: URL, method: FetchMethod, cache: FetchCacheMode): Promise<FetchOutcome> {
  const crossOrigin = url.origin !== location.origin
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  const observer = observeResources()
  const started = performance.now()
  try {
    const response = await fetch(url, {
      method,
      cache,
      signal: controller.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    })
    const bodySize = method === 'HEAD' ? 0 : await measureBody(response, controller)
    if (bodySize === null) {
      return {
        ok: false,
        url: url.href,
        duration: performance.now() - started,
        reason: 'too-large',
        message: `Лимит после распаковки — ${MAX_BODY_MIB} МиБ.`,
        crossOrigin,
      }
    }
    const duration = performance.now() - started
    const timing = typeof performance.getEntriesByName === 'function'
      ? await findTimingEntry([url.href, response.url], started, observer.entries)
      : null
    return {
      ok: true,
      url: response.url || url.href,
      status: response.status,
      statusText: response.statusText,
      type: response.type,
      redirected: response.redirected,
      headers: [...response.headers.entries()],
      bodySize,
      duration,
      timing,
      crossOrigin,
    }
  } catch (error) {
    const duration = performance.now() - started
    if (controller.signal.aborted) {
      return { ok: false, url: url.href, duration, reason: 'timeout', message: 'Сервер не ответил за 15 секунд.', crossOrigin }
    }
    const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error)
    const reason = crossOrigin ? 'cors' : 'network'
    return { ok: false, url: url.href, duration, reason, message, crossOrigin }
  } finally {
    clearTimeout(timer)
    observer.stop()
  }
}
