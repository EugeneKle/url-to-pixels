import { mdiDns, mdiLayersTripleOutline, mdiLanConnect, mdiNumeric } from '@mdi/js'
import type { CheatSection } from '@/cheatsheet/types'

export const layers: CheatSection = {
  id: 'layers',
  title: 'Слои сети',
  icon: mdiLayersTripleOutline,
  color: 'phase-network',
  stations: ['ip', 'udp-tcp'],
  summary: 'Модель TCP/IP из 4 слоёв и номера OSI, которыми все говорят',
  blocks: [
    {
      kind: 'table',
      columns: ['Слой TCP/IP', 'OSI', 'Что живёт', 'Единица данных', 'Пример'],
      rows: [
        ['Прикладной', 'L7 (вместе с L5–L6)', 'HTTP, DNS, SSH, SMTP; TLS обычно относят сюда', 'сообщение', '`GET /index.html`'],
        ['Транспортный', 'L4', 'TCP, UDP; порты', 'сегмент (TCP), датаграмма (UDP)', 'порт `443`'],
        ['Сетевой (межсетевой)', 'L3', 'IP (v4, v6), ICMP; роутеры', 'пакет', 'IP-адрес `203.0.113.7`'],
        ['Канальный', 'L2 (+ L1 физический)', 'Ethernet, Wi‑Fi; MAC-адреса, коммутаторы', 'кадр (frame)', 'до ближайшего роутера'],
      ],
    },
  ],
  note: 'Каждый слой заворачивает данные верхнего в свой конверт — это инкапсуляция. «L4-балансировщик» смотрит на IP и порты, «L7» — на HTTP.',
}

export const transports: CheatSection = {
  id: 'transports',
  title: 'UDP vs TCP vs QUIC',
  icon: mdiLanConnect,
  color: 'phase-transport',
  stations: ['udp-tcp', 'tcp', 'http-versions'],
  summary: 'Чем отличаются три транспорта',
  blocks: [
    {
      kind: 'table',
      columns: ['', 'UDP', 'TCP', 'QUIC'],
      rows: [
        ['Соединение', 'нет', 'да, тройное рукопожатие', 'да, рукопожатие вместе с TLS 1.3'],
        ['Доставка', 'без гарантий', 'гарантирована, потери пересылаются', 'гарантирована'],
        ['Порядок', 'не гарантирован', 'единый поток байтов по порядку', 'по порядку внутри каждого потока'],
        ['Потеря пакета', 'просто пропал', 'тормозит всё соединение (HOL blocking)', 'тормозит только свой поток'],
        ['Шифрование', 'нет', 'нет, TLS работает поверх', 'всегда, TLS 1.3 встроен'],
        ['До первых данных', '0 RTT', '1 RTT (+1 RTT на TLS 1.3)', '1 RTT, при повторе возможен 0-RTT'],
        ['Контроль перегрузки', 'нет', 'да', 'да'],
        ['Где реализован', 'ядро ОС', 'ядро ОС', 'в приложении, поверх UDP'],
        ['Смена сети (Wi‑Fi → LTE)', '—', 'соединение рвётся', 'переживает: соединение по connection ID'],
        ['Кто использует', 'DNS, звонки, игры', 'HTTP/1.1, HTTP/2, SSH, почта', 'HTTP/3'],
      ],
    },
  ],
}

export const ports: CheatSection = {
  id: 'ports',
  title: 'Известные порты',
  icon: mdiNumeric,
  color: 'phase-transport',
  stations: ['udp-tcp'],
  summary: 'Номер порта = какая программа на сервере',
  blocks: [
    {
      kind: 'list',
      mono: true,
      items: [
        { name: '80', text: 'HTTP без шифрования' },
        { name: '443', text: 'HTTPS по TCP и HTTP/3 по UDP' },
        { name: '53', text: 'DNS: обычно UDP, для больших ответов — TCP' },
        { name: '853', text: 'DNS over TLS' },
        { name: '22', text: 'SSH (и git через SSH)' },
        { name: '25', text: 'SMTP: почта между серверами' },
        { name: '587', text: 'SMTP submission: почтовый клиент отправляет письмо' },
        { name: '465', text: 'SMTP поверх TLS сразу' },
        { name: '143 / 993', text: 'IMAP / IMAP поверх TLS' },
        { name: '123', text: 'NTP: синхронизация часов (UDP)' },
        { name: '3306', text: 'MySQL' },
        { name: '5432', text: 'PostgreSQL' },
        { name: '6379', text: 'Redis' },
        { name: '27017', text: 'MongoDB' },
        { name: '8080', text: 'запасной HTTP-порт — договорённость, не стандарт' },
        { name: '3000 / 5173', text: 'частые dev-серверы (Node-фреймворки / Vite) — тоже договорённость' },
      ],
    },
    {
      kind: 'list',
      title: 'Диапазоны (IANA)',
      mono: true,
      items: [
        { name: '0–1023', text: 'системные (well-known)' },
        { name: '1024–49151', text: 'зарегистрированные' },
        { name: '49152–65535', text: 'динамические: отсюда ОС берёт временный порт для твоей стороны соединения' },
      ],
    },
  ],
  note: 'В Linux порт до 1024 может занять только root или процесс с особым правом. Временные порты Linux по умолчанию берёт из своего диапазона, не точно по IANA.',
}

export const dnsRecords: CheatSection = {
  id: 'dns-records',
  title: 'Типы DNS-записей',
  icon: mdiDns,
  color: 'phase-naming',
  stations: ['dns'],
  summary: 'Что можно спросить у DNS',
  blocks: [
    {
      kind: 'list',
      mono: true,
      items: [
        { name: 'A', text: 'имя → IPv4-адрес' },
        { name: 'AAAA', text: 'имя → IPv6-адрес' },
        { name: 'CNAME', text: 'псевдоним: «спроси вот это другое имя». Не ставится на корень зоны рядом с другими записями' },
        { name: 'MX', text: 'почтовые серверы домена, с приоритетом' },
        { name: 'TXT', text: 'произвольный текст: SPF, подтверждение владения доменом' },
        { name: 'NS', text: 'какие серверы авторитетны для зоны' },
        { name: 'SOA', text: 'паспорт зоны: главный сервер, серийный номер, таймеры' },
        { name: 'PTR', text: 'обратный поиск: IP → имя' },
        { name: 'SRV', text: 'где живёт сервис: хост и порт' },
        { name: 'CAA', text: 'какие центры сертификации могут выпускать сертификаты для домена' },
        { name: 'HTTPS / SVCB', text: 'подсказки для подключения: ALPN (например, h3), адреса, ключи ECH' },
      ],
    },
  ],
  note: 'У каждой записи есть TTL — сколько секунд её можно держать в кэше.',
}
