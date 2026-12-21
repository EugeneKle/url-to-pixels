import { mdiLaptop, mdiLinkVariant, mdiServer } from '@mdi/js'
import PacketFlow from '@/components/PacketFlow.vue'
import type { FlowActor, FlowMessage, Station } from '@/types'

// Placeholder content: exercises every step kind until the real lesson is written.
const actors: FlowActor[] = [
  { id: 'browser', label: 'Браузер', icon: mdiLaptop },
  { id: 'server', label: 'Сервер', icon: mdiServer },
]

const messages: FlowMessage[] = [
  {
    from: 'browser',
    to: 'server',
    label: 'Пример запроса',
    note: 'demo',
    detail: 'Пример сообщения. Здесь будет пояснение с `кодом` и [[url]].',
  },
  {
    from: 'server',
    to: 'browser',
    label: 'Потерянный пакет',
    color: 'warning',
    lost: true,
    detail: 'Так выглядит пакет, который **не дошёл**.',
  },
  {
    from: 'server',
    to: 'browser',
    label: 'Пример ответа',
    color: 'success',
    detail: 'Пример ответа. Последнее сообщение — виджет сообщает `done`.',
  },
]

const station: Station = {
  id: 'url',
  phase: 'browser',
  title: 'Что такое URL',
  hook: 'Из каких частей состоит адрес в строке браузера',
  icon: mdiLinkVariant,
  minutes: 5,
  steps: [
    {
      id: 'demo-text',
      kind: 'text',
      title: 'Демо: текстовый шаг',
      body: 'Это заглушка. Здесь будет **короткий** текст про [[url]] и `https://example.com`.\n\nВторой абзац — после пустой строки.',
      analogy: 'Здесь будет аналогия из обычной жизни.',
      devtools: 'Здесь будет подсказка, где это увидеть: например, вкладка **Network** в DevTools.',
    },
    {
      id: 'demo-widget',
      kind: 'widget',
      title: 'Демо: виджет PacketFlow',
      intro: 'Нажмите **Шаг** или **Играть**.',
      component: PacketFlow,
      props: { actors, messages },
    },
    {
      id: 'demo-quiz',
      kind: 'quiz',
      title: 'Демо: вопрос',
      question: 'Какой вариант правильный в этой заглушке?',
      options: ['Первый', 'Второй', 'Третий'],
      correct: 1,
      explain: 'Правильный — **второй**. Здесь будет объяснение.',
    },
  ],
  takeaways: ['Заглушка: первый вывод станции.', 'Заглушка: второй вывод с `кодом`.'],
  terms: [
    {
      id: 'url',
      term: 'URL',
      short: 'Адрес ресурса в интернете: протокол, имя сервера, путь и параметры.',
      more: 'Заглушка: здесь будет развёрнутое объяснение термина.',
    },
  ],
  ready: false,
}

export default station
