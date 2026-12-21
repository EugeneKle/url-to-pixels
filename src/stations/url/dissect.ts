export type PartKind =
  | 'scheme'
  | 'credentials'
  | 'subdomain'
  | 'domain'
  | 'tld'
  | 'host'
  | 'port'
  | 'path'
  | 'query'
  | 'fragment'

export interface UrlPart {
  kind: PartKind
  text: string
  /** separator printed before the part, e.g. '://' */
  prefix: string
  /** default port that the browser hides */
  implicit?: boolean
}

export type HostKind = 'name' | 'ip' | 'localhost' | 'single' | 'none'

export interface ParsedUrl {
  url: URL
  parts: UrlPart[]
  hostKind: HostKind
  /** the input had no scheme and https:// was assumed */
  addedScheme: boolean
}

export type ParseResult = { ok: true; value: ParsedUrl } | { ok: false; reason: string }

const DEFAULT_PORTS: Record<string, string> = { 'http:': '80', 'https:': '443', 'ws:': '80', 'wss:': '443' }

// a tiny slice of the Public Suffix List, enough for the presets and common cases
const TWO_LEVEL_SUFFIXES = new Set(['co.uk', 'org.uk', 'ac.uk', 'com.au', 'com.br', 'co.jp', 'com.ua', 'github.io'])

const OPAQUE_SCHEMES = /^(mailto|data|tel|javascript|about|blob):/i

export function defaultPort(protocol: string): string | undefined {
  return DEFAULT_PORTS[protocol]
}

export function hostKindOf(hostname: string): HostKind {
  if (!hostname) return 'none'
  if (hostname.startsWith('[') || /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) return 'ip'
  if (hostname === 'localhost') return 'localhost'
  if (!hostname.replace(/\.$/, '').includes('.')) return 'single'
  return 'name'
}

export function splitHost(hostname: string): UrlPart[] {
  const kind = hostKindOf(hostname)
  if (kind === 'none') return []
  if (kind !== 'name') return [{ kind: 'host', text: hostname, prefix: '' }]
  const labels = hostname.replace(/\.$/, '').split('.')
  const lastTwo = labels.slice(-2).join('.')
  const suffixSize = labels.length > 2 && TWO_LEVEL_SUFFIXES.has(lastTwo) ? 2 : 1
  const tld = labels.slice(-suffixSize).join('.')
  const domain = labels[labels.length - suffixSize - 1] ?? ''
  const sub = labels.slice(0, labels.length - suffixSize - 1).join('.')
  const parts: UrlPart[] = []
  if (sub) parts.push({ kind: 'subdomain', text: sub, prefix: '' })
  parts.push({ kind: 'domain', text: domain, prefix: sub ? '.' : '' })
  parts.push({ kind: 'tld', text: tld, prefix: '.' })
  return parts
}

function toUrl(input: string): { url: URL; addedScheme: boolean } | null {
  const hasScheme = input.includes('://') || OPAQUE_SCHEMES.test(input)
  const candidate = hasScheme ? input : `https://${input}`
  try {
    return { url: new URL(candidate), addedScheme: !hasScheme }
  } catch {
    return null
  }
}

export function parseUrlInput(raw: string): ParseResult {
  const input = raw.trim()
  if (!input) return { ok: false, reason: 'Строка пустая — введи адрес или выбери пример.' }
  const result = toUrl(input)
  if (!result) {
    return {
      ok: false,
      reason: /\s/.test(input)
        ? 'Это не разобрать как адрес: в имени хоста не бывает пробелов. Браузер отправил бы такое в поиск.'
        : 'Это не разобрать как адрес. Проверь двоеточия, слэши и квадратные скобки — браузер отправил бы такое в поиск.',
    }
  }
  const { url, addedScheme } = result
  const parts: UrlPart[] = [{ kind: 'scheme', text: url.protocol.slice(0, -1), prefix: '' }]
  const slashes = url.href.startsWith(`${url.protocol}//`) ? '://' : ':'

  const credentials = url.password ? `${url.username}:${url.password}` : url.username
  if (credentials) parts.push({ kind: 'credentials', text: credentials, prefix: slashes })

  const hostParts = splitHost(url.hostname)
  const firstHostPrefix = credentials ? '@' : slashes
  hostParts.forEach((part, index) => parts.push(index === 0 ? { ...part, prefix: firstHostPrefix } : part))

  if (url.port) parts.push({ kind: 'port', text: url.port, prefix: ':' })
  else if (url.hostname && defaultPort(url.protocol)) {
    parts.push({ kind: 'port', text: defaultPort(url.protocol) ?? '', prefix: ':', implicit: true })
  }

  const pathPrefix = !url.hostname && !credentials ? slashes : ''
  if (url.pathname) parts.push({ kind: 'path', text: url.pathname, prefix: pathPrefix })
  if (url.search) parts.push({ kind: 'query', text: url.search.slice(1), prefix: '?' })
  if (url.hash) parts.push({ kind: 'fragment', text: url.hash.slice(1), prefix: '#' })

  return { ok: true, value: { url, parts, hostKind: hostKindOf(url.hostname), addedScheme } }
}

export function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

export type OriginPart = 'scheme' | 'host' | 'port'

export interface OriginRow {
  part: OriginPart
  a: string
  b: string
  same: boolean
}

export type OriginComparison =
  | { ok: true; same: boolean; rows: OriginRow[]; originA: string; originB: string }
  | { ok: false; reason: string }

function effectivePort(url: URL): string {
  if (url.port) return url.port
  const fallback = defaultPort(url.protocol)
  return fallback ? `${fallback} (по умолчанию)` : '—'
}

function portNumber(url: URL): string {
  return url.port || defaultPort(url.protocol) || ''
}

export function compareOrigins(rawA: string, rawB: string): OriginComparison {
  const a = parseUrlInput(rawA)
  const b = parseUrlInput(rawB)
  if (!a.ok) return { ok: false, reason: `Адрес A: ${a.reason}` }
  if (!b.ok) return { ok: false, reason: `Адрес B: ${b.reason}` }
  const urlA = a.value.url
  const urlB = b.value.url
  for (const [name, url] of [['A', urlA], ['B', urlB]] as const) {
    if (url.origin === 'null') {
      return { ok: false, reason: `У адреса ${name} со схемой «${url.protocol.slice(0, -1)}» нет обычного origin. Сравнивай http- и https-адреса.` }
    }
  }
  const rows: OriginRow[] = [
    { part: 'scheme', a: urlA.protocol.slice(0, -1), b: urlB.protocol.slice(0, -1), same: urlA.protocol === urlB.protocol },
    { part: 'host', a: urlA.hostname, b: urlB.hostname, same: urlA.hostname === urlB.hostname },
    { part: 'port', a: effectivePort(urlA), b: effectivePort(urlB), same: portNumber(urlA) === portNumber(urlB) },
  ]
  return { ok: true, same: rows.every((row) => row.same), rows, originA: urlA.origin, originB: urlB.origin }
}
