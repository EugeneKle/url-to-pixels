export interface UrlPart {
  key: string
  label: string
  value: string
  hint: string
}

export interface ParsedUrl {
  ok: true
  href: string
  origin: string
  parts: UrlPart[]
  params: { key: string; value: string }[]
  /** what the browser changed while normalising the input */
  notes: string[]
}

export interface UrlError {
  ok: false
  message: string
}

const defaultPorts: Record<string, string> = {
  'http:': '80',
  'https:': '443',
  'ws:': '80',
  'wss:': '443',
  'ftp:': '21',
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function tryParse(input: string, base?: string): URL | null {
  try {
    return base === undefined ? new URL(input) : new URL(input, base)
  } catch {
    return null
  }
}

export function parseUrl(rawInput: string, rawBase: string): ParsedUrl | UrlError {
  const input = rawInput.trim()
  const base = rawBase.trim()
  if (!input) return { ok: false, message: 'Введи адрес, например https://example.com/path?q=1#top' }

  let baseUrl: URL | null = null
  if (base) {
    baseUrl = tryParse(base)
    if (!baseUrl) return { ok: false, message: 'Базовый URL сам невалиден: у него должна быть схема, например https://.' }
  }

  const url = baseUrl ? tryParse(input, baseUrl.href) : tryParse(input)
  if (!url) {
    const looksLikeHost = /^[\w.-]+\.[a-z]{2,}(?:[/:?#]|$)/i.test(input)
    if (!baseUrl && looksLikeHost) {
      return {
        ok: false,
        message:
          'Нет схемы. Адресная строка браузера сама допишет https://, а URL API — нет: для него это относительный путь. Добавь https:// или укажи базовый URL.',
      }
    }
    if (!baseUrl) {
      return { ok: false, message: 'Это не абсолютный URL. Добавь схему (https://) или укажи базовый URL для относительного пути.' }
    }
    return { ok: false, message: 'Браузер не смог разобрать этот адрес. Проверь пробелы, двоеточия и квадратные скобки.' }
  }

  const port = url.port || defaultPorts[url.protocol] || ''
  const parts: UrlPart[] = [
    { key: 'protocol', label: 'Схема', value: url.protocol, hint: 'каким протоколом говорить' },
    ...(url.username ? [{ key: 'username', label: 'Логин', value: url.username, hint: 'устаревший способ, не используй' }] : []),
    ...(url.password ? [{ key: 'password', label: 'Пароль', value: url.password, hint: 'виден всем, кто видит URL' }] : []),
    { key: 'hostname', label: 'Хост', value: url.hostname, hint: 'имя, которое пойдёт в DNS' },
    {
      key: 'port',
      label: 'Порт',
      value: port,
      hint: url.port ? 'указан явно' : port ? 'не указан — берётся порт по умолчанию для схемы' : 'у этой схемы нет порта',
    },
    { key: 'pathname', label: 'Путь', value: url.pathname, hint: 'какой ресурс на сервере' },
    { key: 'search', label: 'Query', value: url.search, hint: 'параметры после ?' },
    { key: 'hash', label: 'Фрагмент', value: url.hash, hint: 'после # — на сервер не уходит' },
  ]

  const params = [...url.searchParams.entries()].map(([key, value]) => ({ key, value }))

  const notes: string[] = []
  if (url.hostname.includes('xn--')) {
    notes.push('Нелатинский домен превратился в punycode (xn--…): DNS понимает только ASCII.')
  }
  const decodedPath = safeDecode(url.pathname)
  if (decodedPath !== url.pathname) notes.push(`Путь закодирован процентами (%XX). Раскодированный: ${decodedPath}`)
  if (url.search.includes('+')) notes.push('В query «+» означает пробел — URLSearchParams так и раскодирует.')
  if (baseUrl && !/^[a-z][a-z\d+.-]*:/i.test(input)) notes.push(`Относительный адрес достроен от базового: ${baseUrl.href}`)
  if (url.origin === 'null') notes.push('Origin = "null": у этой схемы нет сетевого источника (так бывает у data: и file:).')

  return { ok: true, href: url.href, origin: url.origin, parts, params, notes }
}
