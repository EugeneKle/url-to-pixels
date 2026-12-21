import { markRaw, type Component } from 'vue'
import { mdiCellphoneLink, mdiFormatListChecks, mdiLinkVariant, mdiMicroscope, mdiSend, mdiViewList } from '@mdi/js'
import ConnectionLab from '@/lab/ConnectionLab.vue'
import FetchLab from '@/lab/FetchLab.vue'
import MissionsLab from '@/lab/MissionsLab.vue'
import NavigationLab from '@/lab/NavigationLab.vue'
import ResourcesLab from '@/lab/ResourcesLab.vue'
import UrlLab from '@/lab/UrlLab.vue'

export interface Experiment {
  id: string
  title: string
  /** one sentence: what you will see */
  teaser: string
  /** the browser API or tool behind it */
  tool: string
  icon: string
  /** theme color name */
  color: string
  component: Component
}

export const experiments: Experiment[] = [
  {
    id: 'navigation',
    title: 'Эта страница под микроскопом',
    teaser: 'Настоящий водопад загрузки этой страницы: DNS, соединение, TLS, первый байт, DOM.',
    tool: 'Navigation Timing',
    icon: mdiMicroscope,
    color: 'phase-browser',
    component: markRaw(NavigationLab),
  },
  {
    id: 'resources',
    title: 'Что загрузила эта страница',
    teaser: 'Все файлы страницы: протокол, время, размер и что пришло из кэша.',
    tool: 'Resource Timing',
    icon: mdiViewList,
    color: 'phase-http',
    component: markRaw(ResourcesLab),
  },
  {
    id: 'url',
    title: 'Разбор URL',
    teaser: 'Вводишь адрес — видишь, как браузер режет его на части.',
    tool: 'URL · URLSearchParams',
    icon: mdiLinkVariant,
    color: 'phase-naming',
    component: markRaw(UrlLab),
  },
  {
    id: 'fetch',
    title: 'Сделай запрос сам',
    teaser: 'Отправляешь fetch и видишь статус, заголовки, кэш — и CORS, когда он мешает.',
    tool: 'fetch()',
    icon: mdiSend,
    color: 'phase-security',
    component: markRaw(FetchLab),
  },
  {
    id: 'connection',
    title: 'Твоё соединение',
    teaser: 'Что браузер знает о твоей сети, и замер задержки до этого сайта.',
    tool: 'navigator.connection',
    icon: mdiCellphoneLink,
    color: 'phase-transport',
    component: markRaw(ConnectionLab),
  },
  {
    id: 'missions',
    title: 'Миссии в DevTools и терминале',
    teaser: 'Короткие задания в настоящих инструментах — с галочками.',
    tool: 'DevTools · curl · dig',
    icon: mdiFormatListChecks,
    color: 'phase-render',
    component: markRaw(MissionsLab),
  },
]
