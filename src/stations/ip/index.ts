import { mdiIpNetworkOutline } from '@mdi/js'
import type { Station } from '@/types'

const station: Station = {
  id: 'ip',
  phase: 'network',
  title: 'IP и пакеты',
  hook: 'Адреса в интернете и как данные режутся на кусочки',
  icon: mdiIpNetworkOutline,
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
