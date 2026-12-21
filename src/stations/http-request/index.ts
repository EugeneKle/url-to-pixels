import { mdiEmailArrowRightOutline } from '@mdi/js'
import type { Station } from '@/types'

const station: Station = {
  id: 'http-request',
  phase: 'http',
  title: 'HTTP-запрос',
  hook: 'Что именно браузер отправляет серверу',
  icon: mdiEmailArrowRightOutline,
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
