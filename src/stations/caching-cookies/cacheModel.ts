export type CachePolicy = 'max-age' | 'no-cache' | 'no-store'
export type ReloadMode = 'normal' | 'hard'
export type CacheOutcomeKind = 'cache' | 'not-modified' | 'full'

export interface CacheInput {
  policy: CachePolicy
  maxAgeSeconds: number
  etag: boolean
  changedOnServer: boolean
  elapsedSeconds: number
  mode: ReloadMode
}

export interface CacheOutcome {
  kind: CacheOutcomeKind
  reason: string
  /** what went over the network, empty when nothing did */
  request: string[]
  response: string[]
}

const ETAG = '"a1b2"'
const NEW_ETAG = '"c3d4"'

export function cacheControlValue(policy: CachePolicy, maxAgeSeconds: number): string {
  return policy === 'max-age' ? `max-age=${maxAgeSeconds}` : policy
}

export function formatDuration(seconds: number): string {
  if (seconds === 0) return '0 с'
  if (seconds < 60) return `${seconds} с`
  if (seconds < 3600) return `${Math.round(seconds / 60)} мин`
  if (seconds < 86400) return `${Math.round(seconds / 3600)} ч`
  if (seconds < 31536000) return `${Math.round(seconds / 86400)} дн`
  return `${Math.round(seconds / 31536000)} г`
}

function fullResponse(input: CacheInput): string[] {
  const lines = ['200 OK', `Cache-Control: ${cacheControlValue(input.policy, input.maxAgeSeconds)}`]
  if (input.etag) lines.push(`ETag: ${input.changedOnServer ? NEW_ETAG : ETAG}`)
  lines.push('…и весь файл целиком')
  return lines
}

function revalidate(input: CacheInput, why: string): CacheOutcome {
  if (!input.etag) {
    return {
      kind: 'full',
      reason: `${why} Но проверить копию нечем: нет ни ETag, ни Last-Modified. Браузер качает файл заново.`,
      request: ['GET /app.js'],
      response: fullResponse(input),
    }
  }
  const request = ['GET /app.js', `If-None-Match: ${ETAG}`]
  if (input.changedOnServer) {
    return {
      kind: 'full',
      reason: `${why} Браузер спросил с If-None-Match, но файл на сервере изменился, ETag другой — пришёл новый файл.`,
      request,
      response: fullResponse(input),
    }
  }
  return {
    kind: 'not-modified',
    reason: `${why} Браузер спросил с If-None-Match, ETag совпал — сервер ответил 304 без тела, копия снова в деле.`,
    request,
    response: ['304 Not Modified', `ETag: ${ETAG}`],
  }
}

export function decideCache(input: CacheInput): CacheOutcome {
  if (input.mode === 'hard') {
    return {
      kind: 'full',
      reason: 'Жёсткая перезагрузка (и галочка Disable cache) обходит кэш: запрос уходит без If-None-Match, ответ — целиком.',
      request: ['GET /app.js', 'Cache-Control: no-cache'],
      response: fullResponse(input),
    }
  }
  if (input.policy === 'no-store') {
    return {
      kind: 'full',
      reason: 'no-store: браузер ничего не сохранил, поэтому каждый раз качает файл заново.',
      request: ['GET /app.js'],
      response: fullResponse(input),
    }
  }
  if (input.policy === 'no-cache') {
    return revalidate(input, 'no-cache: копия в кэше есть, но брать её без проверки нельзя.')
  }
  const age = formatDuration(input.elapsedSeconds)
  const limit = formatDuration(input.maxAgeSeconds)
  if (input.elapsedSeconds < input.maxAgeSeconds) {
    const stale = input.changedOnServer ? ' Файл на сервере уже новый, но браузер об этом не узнает, пока копия свежая.' : ''
    return {
      kind: 'cache',
      reason: `Копия свежая: прошло ${age} из ${limit}. Браузер берёт её молча, сеть не нужна.${stale}`,
      request: [],
      response: [],
    }
  }
  return revalidate(input, `Копия устарела: прошло ${age}, а свежей она была ${limit}.`)
}
