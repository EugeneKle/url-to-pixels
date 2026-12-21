export type Scenario = 'ok' | 'expired' | 'wrong-host' | 'unknown-ca'

export const scenarios: { id: Scenario; label: string }[] = [
  { id: 'ok', label: 'Всё в порядке' },
  { id: 'expired', label: 'Срок истёк' },
  { id: 'wrong-host', label: 'Чужое имя' },
  { id: 'unknown-ca', label: 'Неизвестный издатель' },
]

export type Field = 'names' | 'validTo' | 'trust'

export interface CertCard {
  role: string
  subject: string
  issuer: string
  /** only for the site certificate */
  names?: string[]
  validFrom: Date
  validTo: Date
  /** only for the root */
  inStore?: boolean
  /** field that fails the check, if any */
  broken?: Field
}

export interface Verdict {
  ok: boolean
  code?: string
  explain: string
}

const DAY = 24 * 60 * 60 * 1000

function shift(today: Date, days: number): Date {
  return new Date(today.getTime() + days * DAY)
}

export function addressFor(scenario: Scenario): string {
  return scenario === 'wrong-host' ? 'pay.shop.example' : 'shop.example'
}

export function chainFor(scenario: Scenario, today: Date): CertCard[] {
  const rogue = scenario === 'unknown-ca'
  const issuer = rogue ? 'Totally Legit CA' : 'Example CA R1'
  const root = rogue ? 'Totally Legit CA' : 'Example Root X1'
  const expired = scenario === 'expired'
  const leaf: CertCard = {
    role: 'Сертификат сайта',
    subject: 'shop.example',
    issuer,
    names: ['shop.example', 'www.shop.example'],
    validFrom: shift(today, expired ? -95 : -40),
    validTo: shift(today, expired ? -5 : 50),
    broken: expired ? 'validTo' : scenario === 'wrong-host' ? 'names' : undefined,
  }
  const rootCard: CertCard = {
    role: 'Корневой',
    subject: root,
    issuer: root,
    validFrom: shift(today, -3000),
    validTo: shift(today, 3000),
    inStore: !rogue,
    broken: rogue ? 'trust' : undefined,
  }
  if (rogue) return [leaf, rootCard]
  const intermediate: CertCard = {
    role: 'Промежуточный',
    subject: issuer,
    issuer: root,
    validFrom: shift(today, -400),
    validTo: shift(today, 700),
  }
  return [leaf, intermediate, rootCard]
}

export function verdictFor(scenario: Scenario): Verdict {
  switch (scenario) {
    case 'ok':
      return {
        ok: true,
        explain: 'Имя совпало, срок не истёк, подписи сходятся до корня из хранилища. Браузер продолжает рукопожатие.',
      }
    case 'expired':
      return {
        ok: false,
        code: 'NET::ERR_CERT_DATE_INVALID',
        explain: 'Срок действия кончился. Чаще всего админ забыл продлить. Ещё бывает, если часы на твоём устройстве врут.',
      }
    case 'wrong-host':
      return {
        ok: false,
        code: 'NET::ERR_CERT_COMMON_NAME_INVALID',
        explain: 'Ты открыл `pay.shop.example`, а в сертификате только `shop.example` и `www.shop.example`. Документ чужой.',
      }
    case 'unknown-ca':
      return {
        ok: false,
        code: 'NET::ERR_CERT_AUTHORITY_INVALID',
        explain: 'Цепочка не доходит до корня, которому браузер доверяет. Так выглядит самоподписанный сертификат — или подделка.',
      }
  }
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' })
}
