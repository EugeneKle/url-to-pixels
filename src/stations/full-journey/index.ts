import { mdiMapMarkerPath } from '@mdi/js'
import type { Station } from '@/types'

const station: Station = {
  id: 'full-journey',
  phase: 'finale',
  title: 'Весь путь целиком',
  hook: 'Собираем все станции в одну историю',
  icon: mdiMapMarkerPath,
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
