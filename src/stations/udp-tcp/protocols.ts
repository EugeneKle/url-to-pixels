import type { SorterCategory, SorterItem } from '@/stations/ip/widgets/sorter'

export const protocolCategories: SorterCategory[] = [
  { id: 'udp', label: 'UDP', color: 'warning' },
  { id: 'tcp', label: 'TCP', color: 'phase-transport' },
]

export const protocolItems: SorterItem[] = [
  {
    id: 'video-call',
    label: 'Видеозвонок в Google Meet',
    answer: 'udp',
    explain: 'Звук и видео в звонках обычно идут по UDP: кадр, опоздавший на полсекунды, уже никому не нужен.',
  },
  {
    id: 'html',
    label: 'Загрузка `index.html` по HTTP/2',
    answer: 'tcp',
    explain: 'HTTP/1.1 и HTTP/2 работают поверх TCP: страница без одного байта — сломанная страница.',
  },
  {
    id: 'dns',
    label: 'DNS-запрос «какой IP у example.com?»',
    answer: 'udp',
    explain: 'Вопрос и ответ влезают в одну датаграмму, а потерю проще переспросить. Если ответ слишком большой, DNS повторит запрос по TCP.',
  },
  {
    id: 'game',
    label: 'Онлайн-шутер: позиции игроков 60 раз в секунду',
    answer: 'udp',
    explain: 'Старая позиция бесполезна, через 16 мс придёт новая. Ждать повтора — значит лагать.',
  },
  {
    id: 'ssh',
    label: 'Терминал по SSH',
    answer: 'tcp',
    explain: 'Потерянная буква в команде `rm` может стоить дорого. Каждый байт должен дойти и по порядку.',
  },
  {
    id: 'download',
    label: 'Скачивание обновления на 2 ГБ',
    answer: 'tcp',
    explain: 'Файл с дыркой не откроется. Тут важна целостность, а не миллисекунды.',
  },
  {
    id: 'http3',
    label: 'Страница по HTTP/3',
    answer: 'udp',
    explain: 'Ловушка: HTTP/3 едет поверх QUIC, а QUIC — поверх UDP. Надёжность и порядок QUIC делает сам, внутри.',
  },
  {
    id: 'websocket',
    label: 'Чат на WebSocket',
    answer: 'tcp',
    explain: 'WebSocket начинается как HTTP-запрос и дальше живёт в том же TCP-соединении.',
  },
]
