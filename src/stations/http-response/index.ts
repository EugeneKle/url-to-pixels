import { mdiEmailArrowLeftOutline } from '@mdi/js'
import type { Station } from '@/types'

const station: Station = {
  id: 'http-response',
  phase: 'http',
  title: 'HTTP-ответ',
  hook: 'Статусы, заголовки и тело ответа',
  icon: mdiEmailArrowLeftOutline,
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
