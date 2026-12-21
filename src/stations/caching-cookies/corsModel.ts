export type CorsMethod = 'GET' | 'POST' | 'PUT' | 'DELETE'
export type BodyType = 'none' | 'text/plain' | 'application/json'
export type AllowOrigin = 'none' | '*' | 'https://app.example' | 'https://other.example'

export const PAGE_ORIGIN = 'https://app.example'
export const API_URL = 'https://api.example/items'

export interface CorsRequest {
  method: CorsMethod
  body: BodyType
  authorization: boolean
  credentials: boolean
}

export interface CorsResponse {
  allowOrigin: AllowOrigin
  allowCredentials: boolean
  allowMethods: boolean
  allowHeaders: boolean
}

export type StageState = 'skipped' | 'ok' | 'fail'

export interface CorsStage {
  title: string
  state: StageState
  text: string
}

export interface CorsVerdict {
  stages: CorsStage[]
  readable: boolean
  /** roughly what Chrome prints, null when there is no error */
  consoleError: string | null
}

export function hasBody(method: CorsMethod): boolean {
  return method === 'POST' || method === 'PUT'
}

/** what makes the request non-simple, empty when it is simple */
export function preflightTriggers(request: CorsRequest): string[] {
  const triggers: string[] = []
  if (request.method === 'PUT' || request.method === 'DELETE') triggers.push(`метод ${request.method}`)
  if (hasBody(request.method) && request.body === 'application/json') triggers.push('Content-Type: application/json')
  if (request.authorization) triggers.push('заголовок Authorization')
  return triggers
}

function originError(request: CorsRequest, response: CorsResponse, preflight: boolean): string | null {
  const prefix = preflight ? "Response to preflight request doesn't pass access control check: " : ''
  if (response.allowOrigin === 'none') {
    return `${prefix}No 'Access-Control-Allow-Origin' header is present on the requested resource.`
  }
  if (response.allowOrigin === 'https://other.example') {
    return `${prefix}The 'Access-Control-Allow-Origin' header has a value 'https://other.example' that is not equal to the supplied origin.`
  }
  if (request.credentials && response.allowOrigin === '*') {
    return `${prefix}The value of the 'Access-Control-Allow-Origin' header in the response must not be the wildcard '*' when the request's credentials mode is 'include'.`
  }
  if (request.credentials && !response.allowCredentials) {
    return `${prefix}The value of the 'Access-Control-Allow-Credentials' header in the response is '' which must be 'true' when the request's credentials mode is 'include'.`
  }
  return null
}

function explainOrigin(request: CorsRequest, response: CorsResponse): string {
  if (response.allowOrigin === 'none') return 'Сервер не прислал Access-Control-Allow-Origin — разрешения нет.'
  if (response.allowOrigin === 'https://other.example') return 'Разрешён чужой origin, а не https://app.example.'
  if (request.credentials && response.allowOrigin === '*') return 'С credentials звёздочка не годится: нужен точный origin.'
  if (request.credentials && !response.allowCredentials) return 'С credentials сервер обязан прислать Access-Control-Allow-Credentials: true.'
  return response.allowOrigin === '*' ? 'Звёздочка: читать может любой сайт.' : 'Origin совпал с разрешённым.'
}

function withPrefix(message: string): string {
  return `Access to fetch at '${API_URL}' from origin '${PAGE_ORIGIN}' has been blocked by CORS policy: ${message}`
}

export function checkCors(request: CorsRequest, response: CorsResponse): CorsVerdict {
  const triggers = preflightTriggers(request)
  const stages: CorsStage[] = []

  if (triggers.length === 0) {
    stages.push({ title: 'Preflight', state: 'skipped', text: 'Не нужен: запрос «простой», браузер шлёт его сразу.' })
  } else {
    const originProblem = originError(request, response, true)
    const methodProblem = (request.method === 'PUT' || request.method === 'DELETE') && !response.allowMethods
    const needsHeaders = request.authorization || (hasBody(request.method) && request.body === 'application/json')
    const headerProblem = needsHeaders && !response.allowHeaders
    let preflightError: string | null = originProblem
    let preflightText = `Нужен из-за: ${triggers.join(', ')}. `
    if (originProblem) {
      preflightText += explainOrigin(request, response)
    } else if (methodProblem) {
      preflightError = `Method ${request.method} is not allowed by Access-Control-Allow-Methods in preflight response.`
      preflightText += `Сервер не разрешил метод ${request.method} в Access-Control-Allow-Methods.`
    } else if (headerProblem) {
      const header = request.authorization ? 'authorization' : 'content-type'
      preflightError = `Request header field ${header} is not allowed by Access-Control-Allow-Headers in preflight response.`
      preflightText += `Сервер не разрешил заголовок ${header} в Access-Control-Allow-Headers.`
    } else {
      preflightText += 'Сервер всё разрешил.'
    }
    stages.push({ title: 'Preflight OPTIONS', state: preflightError ? 'fail' : 'ok', text: preflightText })
    if (preflightError) {
      stages.push({ title: `Основной ${request.method}`, state: 'skipped', text: 'Не отправлен: браузер остановился на preflight.' })
      stages.push({ title: 'JS читает ответ', state: 'fail', text: 'fetch упадёт с TypeError: Failed to fetch.' })
      return { stages, readable: false, consoleError: withPrefix(preflightError) }
    }
  }

  const cookies = request.credentials ? ' вместе с cookie' : ''
  stages.push({
    title: `Основной ${request.method}`,
    state: 'ok',
    text: `Отправлен${cookies}. Сервер его выполнил — что бы ни решил браузер дальше.`,
  })

  const mainError = originError(request, response, false)
  stages.push({
    title: 'JS читает ответ',
    state: mainError ? 'fail' : 'ok',
    text: mainError
      ? `${explainOrigin(request, response)} Ответ пришёл, но браузер не отдаст его в JS.`
      : `${explainOrigin(request, response)} Ответ доступен в JS.`,
  })
  return { stages, readable: !mainError, consoleError: mainError ? withPrefix(mainError) : null }
}
