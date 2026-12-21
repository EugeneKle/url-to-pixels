import { mdiHandshakeOutline } from '@mdi/js'
import type { Station } from '@/types'

const station: Station = {
  id: 'tcp',
  phase: 'transport',
  title: 'TCP-соединение',
  hook: 'Рукопожатие, номера пакетов и повторная отправка',
  icon: mdiHandshakeOutline,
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
