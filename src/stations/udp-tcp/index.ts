import { mdiDoorOpen } from '@mdi/js'
import type { Station } from '@/types'

const station: Station = {
  id: 'udp-tcp',
  phase: 'transport',
  title: 'Порты, UDP и TCP',
  hook: 'Две службы доставки: быстрая и надёжная',
  icon: mdiDoorOpen,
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
