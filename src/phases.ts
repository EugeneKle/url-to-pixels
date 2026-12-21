import type { PhaseId } from '@/types'

export interface PhaseInfo {
  title: string
  /** Vuetify theme color name, usable as `color="..."` or `rgb(var(--v-theme-<color>))` */
  color: string
}

export const phases: Record<PhaseId, PhaseInfo> = {
  browser: { title: 'Браузер', color: 'phase-browser' },
  naming: { title: 'Имена', color: 'phase-naming' },
  network: { title: 'Сеть', color: 'phase-network' },
  transport: { title: 'Транспорт', color: 'phase-transport' },
  security: { title: 'Безопасность', color: 'phase-security' },
  http: { title: 'HTTP', color: 'phase-http' },
  render: { title: 'Отрисовка', color: 'phase-render' },
  finale: { title: 'Финал', color: 'phase-finale' },
}
