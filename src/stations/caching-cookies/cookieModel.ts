export type SameSite = 'Strict' | 'Lax' | 'None'

export interface CookieAttributes {
  secure: boolean
  httpOnly: boolean
  sameSite: SameSite
}

/** good — the browser protects the user here, risk — this is how cookies leak or get abused */
export type Verdict = 'good' | 'neutral' | 'risk'

export interface ScenarioResult {
  id: string
  title: string
  answer: string
  verdict: Verdict
  reason: string
}

export function setCookieHeader(attributes: CookieAttributes): string {
  const parts = ['session=abc123', 'Path=/', 'Max-Age=86400']
  if (attributes.secure) parts.push('Secure')
  if (attributes.httpOnly) parts.push('HttpOnly')
  parts.push(`SameSite=${attributes.sameSite}`)
  return `Set-Cookie: ${parts.join('; ')}`
}

/** Chrome and Edge reject SameSite=None without Secure */
export function isRejected(attributes: CookieAttributes): boolean {
  return attributes.sameSite === 'None' && !attributes.secure
}

export function evaluateCookie(attributes: CookieAttributes): ScenarioResult[] {
  const { secure, httpOnly, sameSite } = attributes
  const rows: ScenarioResult[] = [
    {
      id: 'same-site',
      title: 'Сама страница bank.example запрашивает /api/balance',
      answer: 'уйдёт',
      verdict: 'neutral',
      reason: 'Свой сайт, HTTPS — cookie прикладывается при любых атрибутах. Ради этого она и нужна.',
    },
    {
      id: 'http',
      title: 'Кто-то открыл http://bank.example — без HTTPS',
      answer: secure ? 'не уйдёт' : 'уйдёт открытым текстом',
      verdict: secure ? 'good' : 'risk',
      reason: secure
        ? 'Secure: cookie уходит только по HTTPS, в открытый канал браузер её не отдаст.'
        : 'Без Secure cookie уйдёт и по HTTP — любой в той же Wi-Fi сети может её подсмотреть.',
    },
    {
      id: 'link',
      title: 'Клик по ссылке на bank.example с другого сайта',
      answer: sameSite === 'Strict' ? 'не уйдёт' : 'уйдёт',
      verdict: 'neutral',
      reason:
        sameSite === 'Strict'
          ? 'Strict: с чужого сайта cookie не уходит даже при переходе. Пользователь придёт «разлогиненным», а залогиненным окажется только со следующего перехода внутри сайта.'
          : `${sameSite}: переход по ссылке — обычная навигация, cookie уходит, и пользователь сразу залогинен.`,
    },
    {
      id: 'cross-post',
      title: 'Чужой сайт тайно шлёт POST-форму или fetch на bank.example',
      answer: sameSite === 'None' ? 'уйдёт' : 'не уйдёт',
      verdict: sameSite === 'None' ? 'risk' : 'good',
      reason:
        sameSite === 'None'
          ? 'None: cookie уходит с любого сайта. Запрос выполнится от имени пользователя — это и есть CSRF.'
          : `${sameSite}: фоновые запросы и POST с чужого сайта идут без cookie, CSRF не сработает.`,
    },
    {
      id: 'js',
      title: 'Скрипт на bank.example читает document.cookie',
      answer: httpOnly ? 'не прочитает' : 'прочитает',
      verdict: httpOnly ? 'good' : 'risk',
      reason: httpOnly
        ? 'HttpOnly: cookie видна только браузеру и серверу. Даже внедрённый чужой скрипт (XSS) её не украдёт.'
        : 'Без HttpOnly любой скрипт на странице, включая внедрённый через XSS, может прочитать сессию и отправить её злоумышленнику.',
    },
  ]
  if (!isRejected(attributes)) return rows
  return rows.map((row) => ({
    ...row,
    answer: 'cookie нет',
    verdict: 'neutral',
    reason: 'SameSite=None без Secure браузер отклоняет: cookie не сохранилась, отправлять нечего.',
  }))
}
