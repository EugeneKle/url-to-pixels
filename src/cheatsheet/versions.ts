import { mdiSwapHorizontal } from '@mdi/js'
import type { CheatSection } from '@/cheatsheet/types'

export const httpVersions: CheatSection = {
  id: 'http-versions',
  title: 'HTTP/1.1 vs HTTP/2 vs HTTP/3',
  icon: mdiSwapHorizontal,
  color: 'phase-http',
  stations: ['http-versions'],
  summary: 'Смысл запросов тот же, меняется упаковка и транспорт',
  blocks: [
    {
      kind: 'table',
      columns: ['', 'HTTP/1.1', 'HTTP/2', 'HTTP/3'],
      rows: [
        ['В DevTools (Protocol)', '`http/1.1`', '`h2`', '`h3`'],
        ['Спецификация', '1997, сейчас RFC 9112', '2015, сейчас RFC 9113', '2022, RFC 9114'],
        ['Формат', 'текст', 'бинарные фреймы', 'бинарные фреймы'],
        ['Транспорт', 'TCP', 'TCP', 'QUIC поверх UDP'],
        ['Шифрование', 'по желанию', 'браузеры — только с TLS', 'всегда, встроено в QUIC'],
        ['Запросы в одном соединении', 'по одному за раз; браузер открывает до 6 соединений на хост', 'много параллельно (мультиплексирование)', 'много параллельно, потоки независимы'],
        ['Head-of-line blocking', 'на уровне HTTP: очередь запросов', 'на уровне TCP: потеря пакета тормозит все потоки', 'нет: тормозит только поток с потерей'],
        ['Сжатие заголовков', 'нет', 'HPACK', 'QPACK'],
        ['Новое соединение с TLS 1.3', '2 RTT (TCP + TLS)', '2 RTT (TCP + TLS)', '1 RTT, при повторе возможен 0-RTT'],
        ['Как браузер выбирает', 'по умолчанию', 'ALPN в TLS-рукопожатии', '`Alt-Svc` или DNS-запись HTTPS'],
        ['Server push', 'нет', 'был, браузеры убрали', 'браузеры не поддерживают; замена — 103 Early Hints'],
      ],
    },
  ],
}
