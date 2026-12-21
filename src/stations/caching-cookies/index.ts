import { mdiCookieOutline } from '@mdi/js'
import type { Station } from '@/types'

const station: Station = {
  id: 'caching-cookies',
  phase: 'http',
  title: 'Кэш, cookies, CORS',
  hook: 'Почему второй заход быстрее и кто что может читать',
  icon: mdiCookieOutline,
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
