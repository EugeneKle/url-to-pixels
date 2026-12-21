import { formatBytes, formatMs, pluralRu, shortName } from '@/lab/format'
import { cacheStatus, isCrossOrigin, type CacheStatus, type Observation } from '@/lab/timing'

export interface ResourceRow {
  key: string
  name: string
  url: string
  initiator: string
  protocol: string
  start: number
  duration: number
  transfer: number
  decoded: number
  cache: CacheStatus
  /** a new TCP/QUIC connection was opened for this request */
  newConnection: boolean
  crossOrigin: boolean
}

export type ResourceSort = 'start' | 'duration' | 'size'

const initiatorLabels: Record<string, string> = {
  script: 'скрипт',
  link: '<link>',
  css: 'из CSS',
  img: 'картинка',
  fetch: 'fetch',
  xmlhttprequest: 'XHR',
  beacon: 'beacon',
  iframe: 'iframe',
  video: 'видео',
  audio: 'аудио',
  other: 'другое',
}

export function initiatorLabel(type: string): string {
  return initiatorLabels[type] ?? type
}

export function toResourceRow(entry: PerformanceResourceTiming, index: number): ResourceRow {
  return {
    key: `${index}:${entry.name}`,
    name: shortName(entry.name),
    url: entry.name,
    initiator: entry.initiatorType,
    protocol: entry.nextHopProtocol,
    start: entry.startTime,
    duration: entry.duration,
    transfer: entry.transferSize,
    decoded: entry.decodedBodySize,
    cache: cacheStatus(entry),
    newConnection: entry.connectEnd > entry.connectStart,
    crossOrigin: isCrossOrigin(entry),
  }
}

export function sortResources(rows: ResourceRow[], sort: ResourceSort): ResourceRow[] {
  const copy = [...rows]
  if (sort === 'duration') return copy.sort((a, b) => b.duration - a.duration)
  if (sort === 'size') return copy.sort((a, b) => Math.max(b.decoded, b.transfer) - Math.max(a.decoded, a.transfer))
  return copy.sort((a, b) => a.start - b.start)
}

function isLocalhost(): boolean {
  return ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
}

export function resourceObservations(rows: ResourceRow[]): Observation[] {
  const total = rows.length
  if (total === 0) return []
  const result: Observation[] = []

  const protocols = new Map<string, number>()
  for (const row of rows) {
    if (row.protocol) protocols.set(row.protocol, (protocols.get(row.protocol) ?? 0) + 1)
  }
  const known = [...protocols.values()].reduce((sum, count) => sum + count, 0)
  const [topProtocol, topCount] = [...protocols.entries()].sort((a, b) => b[1] - a[1])[0] ?? ['', 0]
  if (topProtocol && topCount === known) {
    result.push({
      id: 'protocol',
      color: 'phase-network',
      text: `Все ${known} ${pluralRu(known, 'ресурс', 'ресурса', 'ресурсов')} с известным протоколом пришли по ${topProtocol}.`,
    })
  } else if (topProtocol) {
    const list = [...protocols.entries()].map(([name, count]) => `${name} — ${count}`).join(', ')
    result.push({ id: 'protocol', color: 'phase-network', text: `Протоколы вперемешку: ${list}.` })
  }

  const fresh = rows.filter((row) => row.newConnection).length
  const multiplexed = topProtocol === 'h2' || topProtocol === 'h3'
  if (fresh === 0) {
    result.push({
      id: 'connections',
      color: 'phase-transport',
      text: isLocalhost()
        ? 'Ни у одного запроса не видно времени на соединение: на localhost оно занимает меньше миллисекунды и округляется до нуля.'
        : `Ни один запрос не тратил время на новое соединение: все ехали по уже открытым${multiplexed ? ' — по h2/h3 обычно хватает одного соединения на сайт' : ''}.`,
    })
  } else {
    result.push({
      id: 'connections',
      color: 'phase-transport',
      text: `Новое соединение открывалось для ${fresh} из ${total}; остальные переиспользовали уже открытые.`,
    })
  }
  if (topProtocol === 'http/1.1' && total > 6) {
    result.push({
      id: 'h1-limit',
      color: 'warning',
      text: 'По HTTP/1.1 одно соединение везёт один запрос за раз, поэтому браузер открывает до 6 соединений на хост, а остальные запросы ждут в очереди.',
    })
  }

  const cached = rows.filter((row) => row.cache === 'cache').length
  const revalidated = rows.filter((row) => row.cache === 'revalidated').length
  if (cached > 0 || revalidated > 0) {
    const parts = [`${cached} из ${total} взяты из кэша (transferSize = 0)`]
    if (revalidated > 0) parts.push(`${revalidated} — проверены у сервера и пришли как 304`)
    result.push({ id: 'cache', color: 'success', text: `${parts.join(', ')}.` })
  } else {
    result.push({
      id: 'cache',
      color: 'success',
      text: 'Ничего не пришло из кэша. Перезагрузи страницу обычным F5 — и цифра изменится.',
    })
  }

  const transfer = rows.reduce((sum, row) => sum + row.transfer, 0)
  const decoded = rows.reduce((sum, row) => sum + row.decoded, 0)
  if (decoded > 0) {
    result.push({
      id: 'bytes',
      color: 'phase-http',
      text: `По сети пришло ${formatBytes(transfer)}, после распаковки — ${formatBytes(decoded)}.`,
    })
  }

  const hidden = rows.filter((row) => row.cache === 'hidden').length
  if (hidden > 0) {
    result.push({
      id: 'hidden',
      color: 'warning',
      text: `У ${hidden} чужих ресурсов размеры и детали скрыты: их сервер не прислал Timing-Allow-Origin.`,
    })
  }

  const slowest = rows.reduce((max, row) => (row.duration > max.duration ? row : max), rows[0]!)
  result.push({
    id: 'slowest',
    color: 'phase-render',
    text: `Дольше всех грузился ${slowest.name}: ${formatMs(slowest.duration)}.`,
  })

  return result
}
