export type Protocol = 'h1' | 'h2' | 'h3'

export interface JourneyOptions {
  rtt: number
  protocol: Protocol
  dnsCached: boolean
  connectionReused: boolean
  resourcesCached: boolean
}

export interface JourneyRow {
  id: string
  label: string
  start: number
  end: number
  /** station to revisit */
  station: string
  /** one line, mini-markup */
  hint: string
  /** why the segment takes no time: short label and a full sentence */
  skipped?: { label: string; why: string }
}

export interface Journey {
  rows: JourneyRow[]
  ttfb: number
  fcp: number
  lcp: number
  total: number
}

// Model constants, not measurements.
const URL_MS = 5
const DNS_MS = 40
const SERVER_MS = 100
const STATIC_SERVER_MS = 10
const PARSE_MS = 20
const RENDER_MS = 30
const CACHE_READ_MS = 5
const DECODE_MS = 10

export function buildJourney(options: JourneyOptions): Journey {
  const { rtt, protocol, connectionReused, resourcesCached } = options
  const dnsCached = options.dnsCached || connectionReused
  const half = rtt / 2
  const rows: JourneyRow[] = []

  rows.push({
    id: 'url',
    label: 'URL, HSTS, кэш',
    start: 0,
    end: URL_MS,
    station: 'url',
    hint: 'Браузер разбирает [[url|URL]], проверяет список [[hsts|HSTS]] и смотрит, нет ли ответа в кэше.',
  })

  const dnsStart = URL_MS
  const dnsEnd = dnsStart + (dnsCached ? 0 : DNS_MS)
  rows.push({
    id: 'dns',
    label: 'DNS',
    start: dnsStart,
    end: dnsEnd,
    station: 'dns',
    hint: '[[resolver|Резолвер]] превращает имя в IP-адрес. В модели — фиксированные 40 мс.',
    skipped: connectionReused
      ? { label: 'не нужен', why: 'соединение с сервером уже открыто, имя искать не надо' }
      : dnsCached
        ? { label: 'из кэша', why: 'адрес уже лежит в [[dns-cache|DNS-кэше]]' }
        : undefined,
  })

  const connectEnd = dnsEnd + (connectionReused ? 0 : rtt)
  rows.push({
    id: 'connect',
    label: protocol === 'h3' ? 'QUIC + TLS' : 'TCP handshake',
    start: dnsEnd,
    end: connectEnd,
    station: protocol === 'h3' ? 'http-versions' : 'tcp',
    hint:
      protocol === 'h3'
        ? '[[quic|QUIC]] устанавливает соединение и TLS 1.3 за одно рукопожатие — 1 [[rtt|RTT]].'
        : '[[syn|SYN]] → SYN-ACK → [[ack|ACK]]: 1 [[rtt|RTT]] до того, как можно что-то отправить.',
    skipped: connectionReused ? { label: 'уже открыто', why: 'соединение переиспользовано — [[keep-alive|keep-alive]]' } : undefined,
  })

  const tlsEnd = connectEnd + (connectionReused || protocol === 'h3' ? 0 : rtt)
  rows.push({
    id: 'tls',
    label: 'TLS handshake',
    start: connectEnd,
    end: tlsEnd,
    station: 'tls',
    hint: 'TLS 1.3: ключи и [[certificate|сертификат]] за 1 RTT. TLS 1.2 потребовал бы 2.',
    skipped: connectionReused
      ? { label: 'уже открыто', why: 'соединение переиспользовано, ключи уже есть' }
      : protocol === 'h3'
        ? { label: 'внутри QUIC', why: 'в HTTP/3 TLS входит в рукопожатие QUIC' }
        : undefined,
  })

  const requestEnd = tlsEnd + half
  rows.push({
    id: 'request',
    label: 'Запрос летит',
    start: tlsEnd,
    end: requestEnd,
    station: 'http-request',
    hint: '`GET /` с заголовками едет к серверу — половина RTT.',
  })

  const serverEnd = requestEnd + SERVER_MS
  rows.push({
    id: 'server',
    label: 'Сервер думает',
    start: requestEnd,
    end: serverEnd,
    station: 'http-response',
    hint: 'Сервер собирает страницу. Это время плюс дорога — [[ttfb|TTFB]]. В модели — 100 мс.',
  })

  const ttfb = serverEnd + half
  // A fresh connection is in slow start: the 40 KB HTML needs one more round trip.
  const htmlDownload = connectionReused ? 5 : rtt + 5
  const responseEnd = ttfb + htmlDownload
  rows.push({
    id: 'response',
    label: 'Скачивание',
    start: serverEnd,
    end: responseEnd,
    station: 'http-response',
    hint: 'Первый байт летит обратно, потом остальное. На новом соединении [[congestion-control|контроль перегрузки]] начинает осторожно — нужен ещё 1 RTT.',
  })

  const parseEnd = responseEnd + PARSE_MS
  rows.push({
    id: 'parse',
    label: 'Разбор HTML',
    start: ttfb,
    end: parseEnd,
    station: 'rendering',
    hint: 'Парсер строит [[dom|DOM]] прямо по ходу скачивания — не дожидаясь конца файла.',
  })

  const needsNewConnections = protocol === 'h1' && !connectionReused
  const subStart = ttfb + 5
  const subDuration = resourcesCached
    ? CACHE_READ_MS
    : (needsNewConnections ? 2 * rtt : 0) + rtt + STATIC_SERVER_MS + 5
  const subEnd = subStart + subDuration
  rows.push({
    id: 'subresources',
    label: 'CSS и JS',
    start: subStart,
    end: subEnd,
    station: resourcesCached ? 'caching-cookies' : 'http-versions',
    hint: resourcesCached
      ? 'Файлы свежие в [[http-cache|HTTP-кэше]] — запроса в сеть нет вообще.'
      : needsNewConnections
        ? 'HTTP/1.1: соединение занято HTML, браузер открывает новые — снова TCP и TLS.'
        : 'Запросы едут по уже открытому соединению — [[multiplexing|мультиплексирование]].',
  })

  const renderStart = Math.max(parseEnd, subEnd)
  const fcp = renderStart + RENDER_MS
  rows.push({
    id: 'render',
    label: 'Отрисовка',
    start: renderStart,
    end: fcp,
    station: 'rendering',
    hint: 'Ждём [[cssom|CSSOM]] и скрипты из `<head>`, потом style → [[layout|layout]] → [[paint|paint]] → composite. Конец полосы — [[fcp|FCP]].',
  })

  const imageStart = ttfb + 10
  const imageDuration = resourcesCached
    ? CACHE_READ_MS
    : (needsNewConnections ? 2 * rtt : 0) + rtt + STATIC_SERVER_MS + (connectionReused ? 10 : 2 * rtt)
  const imageEnd = imageStart + imageDuration
  const lcp = Math.max(fcp, imageEnd + DECODE_MS)
  rows.push({
    id: 'image',
    label: 'Картинка',
    start: imageStart,
    end: lcp,
    station: 'rendering',
    hint: 'Главная картинка первого экрана. [[preload-scanner|Сканер]] нашёл её рано, но 120 КБ — это несколько RTT. Конец полосы — [[lcp|LCP]].',
  })

  return { rows, ttfb, fcp, lcp, total: Math.max(lcp, fcp) }
}
