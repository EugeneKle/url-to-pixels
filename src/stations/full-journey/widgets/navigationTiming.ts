/** The subset of PerformanceNavigationTiming the widget reads. */
export interface NavigationTimingLike {
  domainLookupStart: number
  domainLookupEnd: number
  connectStart: number
  connectEnd: number
  secureConnectionStart: number
  requestStart: number
  responseStart: number
  responseEnd: number
  domInteractive: number
  domContentLoadedEventStart: number
  loadEventStart: number
  nextHopProtocol: string
  transferSize: number
  encodedBodySize: number
}

export interface TimingRow {
  id: string
  label: string
  station: string
  start: number
  duration: number
  /** set for milestones: a point in time, not a span */
  milestone?: boolean
  /** honest explanation when the value is zero or missing */
  note?: string
}

export interface NavigationSummary {
  rows: TimingRow[]
  end: number
  protocol: string
  fromCache: boolean
}

const protocolNames: Record<string, string> = {
  'http/1.0': 'HTTP/1.0',
  'http/1.1': 'HTTP/1.1',
  h2: 'HTTP/2',
  h2c: 'HTTP/2 без TLS',
  h3: 'HTTP/3',
}

export function protocolName(value: string): string {
  if (!value) return 'не сообщается'
  return protocolNames[value] ?? value
}

function span(from: number, to: number): number {
  return from > 0 && to > from ? to - from : 0
}

export function summarizeNavigation(
  entry: NavigationTimingLike,
  page: { protocol: string; hostname: string },
): NavigationSummary {
  const fromCache = entry.transferSize === 0 && entry.encodedBodySize > 0
  const cached = 'страница взята из кэша — сеть не понадобилась'
  const reused = fromCache ? cached : 'соединение уже было открыто (keep-alive) — рукопожатие не нужно'
  const hasTls = entry.secureConnectionStart > 0
  const isQuic = entry.nextHopProtocol === 'h3'
  const isLocal = page.hostname === 'localhost' || page.hostname === '127.0.0.1' || page.hostname === '[::1]'
  const tcpEnd = hasTls ? entry.secureConnectionStart : entry.connectEnd

  const dns = span(entry.domainLookupStart, entry.domainLookupEnd)
  const tcp = span(entry.connectStart, tcpEnd)
  const tls = hasTls ? span(entry.secureConnectionStart, entry.connectEnd) : 0
  const ttfb = span(entry.requestStart, entry.responseStart)
  const download = span(entry.responseStart, entry.responseEnd)

  let tlsNote: string | undefined
  if (page.protocol === 'http:') tlsNote = 'страница открыта по http:// (например, localhost) — TLS здесь нет'
  else if (tls === 0 && isQuic && tcp > 0) tlsNote = 'в QUIC TLS встроен в рукопожатие и может не считаться отдельно'
  else if (tls === 0) tlsNote = reused

  const rows: TimingRow[] = [
    {
      id: 'dns',
      label: 'DNS',
      station: 'dns',
      start: entry.domainLookupStart,
      duration: dns,
      note:
        dns > 0
          ? undefined
          : fromCache
            ? cached
            : isLocal
              ? 'для localhost DNS не нужен — адрес известен заранее'
              : 'адрес был в DNS-кэше или соединение уже было открыто',
    },
    {
      id: 'tcp',
      label: isQuic ? 'Соединение (QUIC)' : 'TCP handshake',
      station: isQuic ? 'http-versions' : 'tcp',
      start: entry.connectStart,
      duration: tcp,
      note:
        tcp > 0
          ? undefined
          : isQuic && tls > 0
            ? 'в QUIC соединение и TLS — одно рукопожатие; Chrome записывает всё его время в строку TLS'
            : isLocal && !fromCache
            ? 'на localhost рукопожатие занимает доли миллисекунды — или соединение уже было открыто'
            : reused,
    },
    {
      id: 'tls',
      label: 'TLS handshake',
      station: 'tls',
      start: entry.secureConnectionStart,
      duration: tls,
      note: tlsNote,
    },
    {
      id: 'ttfb',
      label: 'Запрос → первый байт',
      station: 'http-response',
      start: entry.requestStart,
      duration: ttfb,
      note: fromCache ? cached : undefined,
    },
    {
      id: 'download',
      label: 'Скачивание HTML',
      station: 'http-response',
      start: entry.responseStart,
      duration: download,
    },
    {
      id: 'interactive',
      label: 'domInteractive',
      station: 'rendering',
      start: entry.domInteractive,
      duration: 0,
      milestone: true,
      note: 'HTML разобран, DOM готов',
    },
    {
      id: 'dcl',
      label: 'DOMContentLoaded',
      station: 'rendering',
      start: entry.domContentLoadedEventStart,
      duration: 0,
      milestone: true,
      note: 'и defer-скрипты выполнены',
    },
    {
      id: 'load',
      label: 'load',
      station: 'rendering',
      start: entry.loadEventStart,
      duration: 0,
      milestone: true,
      note: entry.loadEventStart === 0 ? 'ещё не наступило — нажми «Обновить» чуть позже' : 'догрузилось всё остальное',
    },
  ]

  const end = Math.max(entry.loadEventStart, entry.domContentLoadedEventStart, entry.responseEnd, 1)
  return { rows, end, protocol: protocolName(entry.nextHopProtocol), fromCache }
}
