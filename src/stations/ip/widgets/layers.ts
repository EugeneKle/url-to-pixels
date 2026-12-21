export interface Layer {
  id: 'http' | 'tcp' | 'ip' | 'frame'
  name: string
  /** TCP/IP model layer */
  level: string
  /** theme color name */
  color: string
  /** one line on the box itself */
  head: string
  fields: string[]
  /** header bytes this layer adds */
  bytes: number
  bytesNote?: string
  /** who reads this header, mini-markup */
  reader: string
}

export const HTTP_TEXT = 'GET / HTTP/1.1\nHost: example.com\nAccept: text/html'

/** HTTP/1.1 lines end with CRLF and the header block ends with an empty line */
export function httpBytes(text: string): number {
  const wire = text
    .split('\n')
    .map((line) => `${line}\r\n`)
    .join('')
  return new TextEncoder().encode(`${wire}\r\n`).length
}

/** inner → outer; `routed` = after the packet went through the home router */
export function buildLayers(routed: boolean): Layer[] {
  return [
    {
      id: 'http',
      name: 'HTTP-запрос',
      level: 'прикладной',
      color: 'phase-http',
      head: 'HTTP',
      fields: ['Метод и путь: `GET /`', 'Заголовки: `Host`, `Accept`…'],
      bytes: httpBytes(HTTP_TEXT),
      bytesNote: 'настоящий браузер шлёт ещё десяток заголовков',
      reader: 'Только браузер и программа-сервер. Остальным по пути неинтересно, а с HTTPS — и не видно.',
    },
    {
      id: 'tcp',
      name: 'TCP-сегмент',
      level: 'транспортный',
      color: 'phase-transport',
      head: routed ? 'TCP · порт 40117 → 443' : 'TCP · порт 52814 → 443',
      fields: [
        routed ? 'Порт отправителя: `40117` — NAT мог поменять и его' : 'Порт отправителя: `52814`',
        'Порт получателя: `443`',
        'Номера байтов: `seq`, `ack`',
        'Флаги: `SYN`, `ACK`, `FIN`…',
      ],
      bytes: 20,
      bytesNote: 'минимум',
      reader:
        'Две конечные точки: ОС твоего компьютера и ОС сервера. Роутеры внутрь не смотрят — кроме домашнего с NAT: он может подменить порт.',
    },
    {
      id: 'ip',
      name: 'IP-пакет',
      level: 'межсетевой',
      color: 'phase-network',
      head: routed ? 'IP · 198.51.100.23 → 203.0.113.10 · TTL 63' : 'IP · 192.168.0.12 → 203.0.113.10 · TTL 64',
      fields: [
        routed ? 'Откуда: `198.51.100.23` — подменил NAT' : 'Откуда: `192.168.0.12`',
        'Куда: `203.0.113.10`',
        routed ? 'TTL: `63` — роутер отнял 1' : 'TTL: `64`',
        'Что внутри: TCP (код `6`)',
      ],
      bytes: 20,
      bytesNote: 'IPv4, минимум',
      reader: 'Каждый роутер на пути: смотрит «Куда», уменьшает TTL и выбирает следующий хоп.',
    },
    {
      id: 'frame',
      name: 'Кадр Ethernet',
      level: 'канальный',
      color: 'tertiary',
      head: routed ? 'Ethernet · кому: роутер провайдера' : 'Ethernet · кому: домашний роутер',
      fields: [
        routed ? 'Кому: [[mac-address|MAC-адрес]] роутера провайдера' : 'Кому: [[mac-address|MAC-адрес]] домашнего роутера',
        routed ? 'От кого: MAC-адрес домашнего роутера' : 'От кого: MAC-адрес ноутбука',
        'Что внутри: IPv4',
        'В конце — контрольная сумма кадра',
      ],
      bytes: 18,
      bytesNote: '14 в начале + 4 в конце; у Wi-Fi заголовок длиннее',
      reader:
        'Только соседнее устройство. Каждый роутер снимает кадр целиком и надевает новый — для следующего участка пути.',
    },
  ]
}
