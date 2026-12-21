import { mdiLayersTripleOutline } from '@mdi/js'
import type { Station } from '@/types'

const station: Station = {
  id: 'http-versions',
  phase: 'http',
  title: 'HTTP/1.1, HTTP/2, HTTP/3',
  hook: 'Три поколения одного протокола',
  icon: mdiLayersTripleOutline,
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
