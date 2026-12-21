export interface Door {
  /** null = nobody listens */
  port: number | null
  name: string
  program: string
}

export const SERVER_IP = '203.0.113.10'

export const DOORS: Door[] = [
  { port: 22, name: 'SSH', program: 'удалённый терминал' },
  { port: 25, name: 'SMTP', program: 'приём почты' },
  { port: 53, name: 'DNS', program: 'DNS-сервер' },
  { port: 80, name: 'HTTP', program: 'веб-сервер' },
  { port: 443, name: 'HTTPS', program: 'веб-сервер с TLS' },
  { port: null, name: 'Закрыто', program: 'никто не слушает' },
]

export interface IncomingPacket {
  /** mini-markup */
  text: string
  /** destination port written in the packet */
  port: number
  /** mini-markup */
  explain: string
}

export const PACKETS: IncomingPacket[] = [
  {
    text: 'Браузер открывает `https://shop.example/cart`',
    port: 443,
    explain: 'Схема `https://` без явного порта — значит 443.',
  },
  {
    text: 'Ноутбук спрашивает: «какой IP у `api.example`?»',
    port: 53,
    explain: 'DNS слушает порт 53, чаще всего по UDP.',
  },
  {
    text: 'Админ набирает в терминале `ssh deploy@shop.example`',
    port: 22,
    explain: 'SSH — порт 22. Его же использует `git` при адресах вида `git@github.com:…`.',
  },
  {
    text: 'Кто-то открыл старую ссылку `http://shop.example` — без s',
    port: 80,
    explain: 'Обычный HTTP — порт 80. Обычно сервер тут же отвечает редиректом на HTTPS.',
  },
  {
    text: 'Чужой почтовый сервер привёз письмо для `info@shop.example`',
    port: 25,
    explain: 'Почтовые серверы передают письма друг другу по SMTP на порт 25.',
  },
  {
    text: 'Пакет на порт 3389 — удалённый рабочий стол Windows',
    port: 3389,
    explain:
      'Эту дверь никто не открывал. ОС ответит отказом, и браузер в таком случае пишет `ERR_CONNECTION_REFUSED`. Файрвол может и молча выбросить пакет — тогда будет таймаут.',
  },
]

/** a port nobody listens on lands at the closed door */
export function doorFor(port: number): Door | undefined {
  return DOORS.find((door) => door.port === port) ?? DOORS.find((door) => door.port === null)
}
