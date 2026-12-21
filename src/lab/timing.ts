export interface WaterfallRow {
  id: string
  label: string
  /** ms from the start of the timeline */
  start: number
  end: number
  /** theme color name */
  color: string
  /** short explanation shown under the label */
  hint?: string
}

export type CacheStatus = 'cache' | 'revalidated' | 'network' | 'hidden' | 'unknown'

/** Chromium-only fields that TS's DOM lib may not know yet */
interface ExtraTimingFields {
  deliveryType?: string
  responseStatus?: number
}

function extra(entry: PerformanceResourceTiming): ExtraTimingFields {
  return entry as unknown as ExtraTimingFields
}

export function deliveryType(entry: PerformanceResourceTiming): string | undefined {
  return extra(entry).deliveryType
}

export function responseStatus(entry: PerformanceResourceTiming): number | undefined {
  const status = extra(entry).responseStatus
  return typeof status === 'number' && status > 0 ? status : undefined
}

export function isCrossOrigin(entry: PerformanceResourceTiming): boolean {
  try {
    return new URL(entry.name).origin !== location.origin
  } catch {
    return false
  }
}

export function cacheStatus(entry: PerformanceResourceTiming): CacheStatus {
  const { transferSize, encodedBodySize, decodedBodySize } = entry
  if (transferSize === 0 && decodedBodySize > 0) return 'cache'
  // only the headers of a 304 travelled, the body came from the local cache
  const cachedBody = deliveryType(entry) === 'cache'
  if (transferSize > 0 && (cachedBody || (encodedBodySize > 0 && transferSize < encodedBodySize))) return 'revalidated'
  if (cachedBody) return 'cache'
  if (transferSize === 0 && encodedBodySize === 0 && decodedBodySize === 0) {
    return isCrossOrigin(entry) ? 'hidden' : 'unknown'
  }
  return 'network'
}

export const cacheStatusLabels: Record<CacheStatus, string> = {
  cache: 'из кэша',
  revalidated: 'проверен (304)',
  network: 'по сети',
  hidden: 'скрыто',
  unknown: '—',
}

export const cacheStatusColors: Record<CacheStatus, string> = {
  cache: 'success',
  revalidated: 'info',
  network: 'phase-http',
  hidden: 'warning',
  unknown: 'surface-variant',
}

/** decoded / encoded, or null when the body was not compressed or sizes are hidden */
export function compressionRatio(entry: PerformanceResourceTiming): number | null {
  const { encodedBodySize, decodedBodySize } = entry
  if (encodedBodySize <= 0 || decodedBodySize <= encodedBodySize) return null
  return decodedBodySize / encodedBodySize
}

function span(start: number, end: number): { start: number; end: number } {
  if (start <= 0 || end <= 0 || end < start) return { start: Math.max(start, 0), end: Math.max(start, 0) }
  return { start, end }
}

/** Splits a navigation entry into consecutive phases; timestamps are already relative to navigation start. */
export function navigationRows(entry: PerformanceNavigationTiming): WaterfallRow[] {
  const tlsStart = entry.secureConnectionStart > 0 ? entry.secureConnectionStart : 0
  const tcpEnd = tlsStart || entry.connectEnd
  const rows: WaterfallRow[] = [
    {
      id: 'redirect',
      label: 'Редирект',
      ...span(entry.redirectStart, entry.redirectEnd),
      color: 'phase-browser',
      hint: 'ответы 301/302 до настоящего документа',
    },
    {
      id: 'cache',
      label: 'Проверка кэша',
      ...span(entry.fetchStart, entry.domainLookupStart),
      color: 'phase-browser',
      hint: 'Service Worker и HTTP-кэш браузера',
    },
    {
      id: 'dns',
      label: 'DNS',
      ...span(entry.domainLookupStart, entry.domainLookupEnd),
      color: 'phase-naming',
      hint: 'имя → IP-адрес',
    },
    {
      id: 'tcp',
      label: 'Соединение',
      ...span(entry.connectStart, tcpEnd),
      color: 'phase-transport',
      hint: 'TCP-рукопожатие (или QUIC при h3)',
    },
    {
      id: 'tls',
      label: 'TLS',
      ...span(tlsStart, tlsStart ? entry.connectEnd : 0),
      color: 'phase-security',
      hint: 'договорились о шифровании',
    },
    {
      id: 'wait',
      label: 'Запрос → первый байт',
      ...span(entry.requestStart, entry.responseStart),
      color: 'phase-http',
      hint: 'запрос летит, сервер думает, первый байт летит обратно',
    },
    {
      id: 'download',
      label: 'Скачивание HTML',
      ...span(entry.responseStart, entry.responseEnd),
      color: 'phase-http',
      hint: 'от первого до последнего байта',
    },
    {
      id: 'parse',
      label: 'Разбор HTML',
      ...span(entry.responseStart, entry.domInteractive),
      color: 'phase-render',
      hint: 'до domInteractive: DOM построен',
    },
    {
      id: 'dcl',
      label: 'Скрипты → DOMContentLoaded',
      ...span(entry.domInteractive, entry.domContentLoadedEventEnd),
      color: 'phase-render',
      hint: 'выполнились defer- и module-скрипты',
    },
    {
      id: 'load',
      label: 'Остальное → load',
      ...span(entry.domContentLoadedEventEnd, entry.loadEventEnd),
      color: 'phase-render',
      hint: 'картинки, стили и прочее догружено',
    },
  ]
  return rows
}

export interface ZeroExplanation {
  id: string
  text: string
}

/** Honest reasons for phases that measured as zero. */
export function explainZeros(entry: PerformanceNavigationTiming, protocol: string, hostname: string): ZeroExplanation[] {
  const result: ZeroExplanation[] = []
  const isLocal = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]'
  const fromCache = entry.transferSize === 0 && entry.decodedBodySize > 0
  const dns = entry.domainLookupEnd - entry.domainLookupStart
  const connect = entry.connectEnd - entry.connectStart
  const isHttp = protocol === 'http:'

  if (fromCache) {
    result.push({
      id: 'cache',
      text: 'Документ взят из кэша браузера: сеть не понадобилась, поэтому DNS, соединение и TLS равны нулю.',
    })
    return result
  }
  if (isLocal && (dns === 0 || connect === 0)) {
    result.push({
      id: 'local',
      text: 'Сайт открыт с localhost: сервер на этом же компьютере, поэтому DNS и соединение занимают доли миллисекунды и округляются до нуля.',
    })
  } else if (dns === 0) {
    result.push({
      id: 'dns',
      text: 'DNS = 0: адрес уже был в DNS-кэше браузера или ОС, или браузер переиспользовал открытое соединение и вообще не искал адрес.',
    })
  }
  if (!isLocal && connect === 0) {
    result.push({
      id: 'connect',
      text: 'Соединение = 0: браузер переиспользовал уже открытое соединение с этим сервером (keep-alive). Частая картина при перезагрузке.',
    })
  }
  if (isHttp) {
    result.push({
      id: 'tls',
      text: 'TLS нет: страница открыта по http:// (например, localhost при разработке), шифрования нет. На GitHub Pages тут будет HTTPS.',
    })
  } else if (entry.secureConnectionStart === 0 && connect === 0) {
    result.push({ id: 'tls', text: 'TLS = 0 по той же причине: шифрованное соединение уже было готово.' })
  }
  if (entry.redirectEnd === 0) {
    result.push({
      id: 'redirect',
      text: 'Редиректа не было (или он шёл через другой сайт — тогда браузер скрывает его время).',
    })
  }
  return result
}

export interface Observation {
  id: string
  text: string
  /** theme color name */
  color: string
}
