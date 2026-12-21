import { mdiPaletteOutline } from '@mdi/js'
import type { Station } from '@/types'

const station: Station = {
  id: 'rendering',
  phase: 'render',
  title: 'От байтов до пикселей',
  hook: 'Как HTML и CSS превращаются в картинку',
  icon: mdiPaletteOutline,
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
