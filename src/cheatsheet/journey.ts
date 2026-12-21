import { mdiMapMarkerPath } from '@mdi/js'
import type { CheatSection } from '@/cheatsheet/types'

export const journey: CheatSection = {
  id: 'journey',
  title: 'Весь путь в одну полосу',
  icon: mdiMapMarkerPath,
  color: 'phase-browser',
  summary: 'От Enter в адресной строке до пикселей — по порядку',
  blocks: [
    {
      kind: 'list',
      numbered: true,
      items: [
        { name: 'URL', text: 'Браузер разбирает адрес: схема, хост, путь. Проверяет HSTS и сразу меняет http на https, если сайт так просил.', station: 'url' },
        { name: 'DNS', text: 'Имя превращается в IP-адрес: кэш браузера → кэш ОС → резолвер → авторитетный сервер.', station: 'dns' },
        { name: 'IP', text: 'Данные режутся на пакеты, роутеры передают их по цепочке до нужного адреса.', station: 'ip' },
        { name: 'UDP или TCP', text: 'Порт выбирает программу на сервере. TCP — надёжно и по порядку, UDP — быстро и без гарантий.', station: 'udp-tcp' },
        { name: 'TCP-рукопожатие', text: '`SYN` → `SYN-ACK` → `ACK`: один RTT, прежде чем можно слать данные.', station: 'tcp' },
        { name: 'TLS', text: 'Договорились о ключах и проверили сертификат. TLS 1.3 — ещё один RTT, потом всё зашифровано.', station: 'tls' },
        { name: 'HTTP-запрос', text: 'Метод, путь, заголовки, cookies — и тело, если есть.', station: 'http-request' },
        { name: 'HTTP-ответ', text: 'Статус, заголовки и тело — обычно сжатое gzip, br или zstd.', station: 'http-response' },
        { name: 'Кэш, cookies, CORS', text: 'Что можно не скачивать заново, что отправлять обратно и кому можно читать ответ.', station: 'caching-cookies' },
        { name: 'HTTP/1.1 → 2 → 3', text: 'Как по одному соединению едут сразу много запросов и почему HTTP/3 живёт на QUIC.', station: 'http-versions' },
        { name: 'Рендеринг', text: 'HTML → DOM, CSS → CSSOM, дальше style → layout → paint → composite.', station: 'rendering' },
        { name: 'Всё вместе', text: 'Водопад в DevTools — это все шаги выше на одной картинке.', station: 'full-journey' },
      ],
    },
  ],
}
