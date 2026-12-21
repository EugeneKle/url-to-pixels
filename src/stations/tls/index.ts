import { mdiLockOutline } from '@mdi/js'
import type { Station } from '@/types'

const station: Station = {
  id: 'tls',
  phase: 'security',
  title: 'TLS и HTTPS',
  hook: 'Как договориться о секрете при всех на виду',
  icon: mdiLockOutline,
  minutes: 5,
  steps: [
    {
      id: 'placeholder',
      kind: 'text',
      title: 'Скоро здесь будет урок',
      body: 'Эта станция ещё в работе. Можно идти дальше — ничего не заблокировано.',
    },
  ],
  takeaways: [],
  terms: [],
  ready: false,
}

export default station
