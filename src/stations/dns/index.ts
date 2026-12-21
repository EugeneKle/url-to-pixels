import { mdiBookOpenPageVariantOutline } from '@mdi/js'
import type { Station } from '@/types'

const station: Station = {
  id: 'dns',
  phase: 'naming',
  title: 'DNS: имя → адрес',
  hook: 'Как браузер узнаёт, куда идти по имени сайта',
  icon: mdiBookOpenPageVariantOutline,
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
