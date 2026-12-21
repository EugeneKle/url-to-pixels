import type { RawLine } from './raw'

export const builderMethods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const
export type BuilderMethod = (typeof builderMethods)[number]
export type BodyFormat = 'json' | 'form'

export interface BuilderState {
  method: BuilderMethod
  path: string
  language: boolean
  auth: boolean
  cookie: boolean
  format: BodyFormat
  body: string
}

export const HOST = 'shop.example'
const PAGE = `https://${HOST}/catalog`
const TOKEN = 'Bearer 9f8e7d6c'
const SESSION = 'session=7f3a9c'
const LANGUAGE = 'ru,en;q=0.9'

export const contentTypes: Record<BodyFormat, string> = {
  json: 'application/json',
  form: 'application/x-www-form-urlencoded',
}

export const sampleBodies: Record<BodyFormat, string> = {
  json: '{"productId": 42, "qty": 1}',
  form: 'productId=42&qty=1',
}

export function hasBody(method: BuilderMethod): boolean {
  return method === 'POST' || method === 'PUT' || method === 'PATCH'
}

export function normalizePath(path: string): string {
  const trimmed = path.trim().replace(/\s+/g, '%20')
  if (!trimmed) return '/'
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`
}

export function byteLength(text: string): number {
  return new TextEncoder().encode(text).length
}

interface Header {
  name: string
  value: string
  explain: string
}

function headers(state: BuilderState): Header[] {
  const body = hasBody(state.method)
  const list: Header[] = [
    {
      name: 'Host',
      value: HOST,
      explain: '`Host` — какой сайт нужен. На одном IP их может быть много. Браузер ставит сам.',
    },
    {
      name: 'User-Agent',
      value: 'Mozilla/5.0 (…) Chrome/… Safari/537.36',
      explain: '`User-Agent` — кто спрашивает: браузер и ОС. Браузер ставит сам.',
    },
    {
      name: 'Accept',
      value: 'application/json',
      explain: '`Accept` — в каком формате хочу ответ. Здесь задан в `fetch`; без него было бы `*/*`.',
    },
  ]
  if (state.language) {
    list.push({
      name: 'Accept-Language',
      value: LANGUAGE,
      explain: '`Accept-Language` — какие языки предпочитаю; `q=0.9` — вес, чуть меньше первого.',
    })
  }
  list.push({
    name: 'Accept-Encoding',
    value: 'gzip, deflate, br, zstd',
    explain: '`Accept-Encoding` — какие сжатия браузер умеет распаковать. Браузер ставит сам, из JS не поменять.',
  })
  if (state.auth) {
    list.push({
      name: 'Authorization',
      value: TOKEN,
      explain: '`Authorization` — токен, который фронт сам хранит и сам добавляет в `fetch`.',
    })
  }
  if (state.cookie) {
    list.push({
      name: 'Cookie',
      value: SESSION,
      explain: '`Cookie` — сессия, которую сервер выдал раньше. Браузер подставляет сам; в `fetch` её не задать.',
    })
  }
  list.push({
    name: 'Referer',
    value: PAGE,
    explain: '`Referer` — с какой страницы сделан запрос. Да, с опечаткой: так записали в спецификации 1996 года.',
  })
  if (state.method !== 'GET') {
    list.push({
      name: 'Origin',
      value: `https://${HOST}`,
      explain: '`Origin` — с какого сайта запрос. Браузер ставит его ко всем запросам, кроме GET и HEAD, и к любому `fetch` на чужой сайт — по нему работает CORS.',
    })
  }
  if (body) {
    list.push(
      {
        name: 'Content-Type',
        value: contentTypes[state.format],
        explain: '`Content-Type` — как читать тело. Без него сервер не поймёт, JSON это или форма.',
      },
      {
        name: 'Content-Length',
        value: String(byteLength(state.body)),
        explain: '`Content-Length` — размер тела в **байтах**, не в символах: кириллическая буква в UTF-8 занимает 2 байта. Браузер считает сам.',
      },
    )
  }
  return list
}

export function buildRaw(state: BuilderState): RawLine[] {
  const path = normalizePath(state.path)
  const lines: RawLine[] = [
    {
      text: `${state.method} ${path} HTTP/1.1`,
      explain: `**Строка запроса**: метод \`${state.method}\`, цель \`${path}\` (путь и query, без домена), версия протокола \`HTTP/1.1\`.`,
    },
    ...headers(state).map((header) => ({ text: `${header.name}: ${header.value}`, explain: header.explain })),
    {
      text: '',
      explain: '**Пустая строка** — граница: заголовки закончились. После неё — тело или ничего.',
    },
  ]
  if (hasBody(state.method)) {
    const bodyExplain = `**Тело**: ${byteLength(state.body)} байт в формате \`${contentTypes[state.format]}\`. Сервер читает ровно столько, сколько сказано в \`Content-Length\`.`
    for (const text of state.body.split('\n')) lines.push({ text, explain: bodyExplain })
  }
  return lines
}

function jsBodyExpression(state: BuilderState): string {
  if (state.format === 'json') {
    try {
      return `JSON.stringify(${JSON.stringify(JSON.parse(state.body))})`
    } catch {
      // not valid JSON: send the text as is
    }
  }
  return jsString(state.body)
}

function jsString(value: string): string {
  return `'${JSON.stringify(value).slice(1, -1).replace(/\\"/g, '"').replace(/'/g, "\\'")}'`
}

export function buildFetch(state: BuilderState): string {
  const path = normalizePath(state.path)
  const headerLines = [`    'Accept': 'application/json',`]
  if (state.language) headerLines.push(`    'Accept-Language': '${LANGUAGE}',`)
  if (state.auth) headerLines.push(`    'Authorization': '${TOKEN}',`)
  if (hasBody(state.method)) headerLines.push(`    'Content-Type': '${contentTypes[state.format]}',`)

  const options: string[] = []
  if (state.method !== 'GET') options.push(`  method: '${state.method}',`)
  options.push('  headers: {', ...headerLines, '  },')
  if (hasBody(state.method)) options.push(`  body: ${jsBodyExpression(state)},`)

  const lines = [`await fetch(${jsString(path)}, {`, ...options, '})']
  const automatic = ['Host', 'User-Agent', 'Accept-Encoding', 'Referer']
  if (state.method !== 'GET') automatic.push('Origin')
  if (state.cookie) automatic.push('Cookie')
  lines.push(`// ${automatic.join(', ')}`, '// браузер добавит сам')
  return lines.join('\n')
}

function shellQuote(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`
}

export function buildCurl(state: BuilderState): string {
  const path = normalizePath(state.path)
  const parts = ['curl -v', shellQuote(`https://${HOST}${path}`)]
  if (state.method !== 'GET' && state.method !== 'POST') parts.push(`-X ${state.method}`)
  parts.push(`-H 'Accept: application/json'`)
  if (state.language) parts.push(`-H 'Accept-Language: ${LANGUAGE}'`)
  if (state.auth) parts.push(`-H 'Authorization: ${TOKEN}'`)
  if (state.cookie) parts.push(`-H 'Cookie: ${SESSION}'`)
  if (hasBody(state.method)) {
    parts.push(`-H 'Content-Type: ${contentTypes[state.format]}'`)
    parts.push(`--data-raw ${shellQuote(state.body)}`)
  }
  return parts.join(' \\\n  ')
}
