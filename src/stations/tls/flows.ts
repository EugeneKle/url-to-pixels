import { mdiLaptop, mdiServer } from '@mdi/js'
import type { FlowActor, FlowMessage } from '@/types'

export const handshakeActors: FlowActor[] = [
  { id: 'browser', label: 'Браузер', icon: mdiLaptop },
  { id: 'server', label: 'shop.example', icon: mdiServer },
]

export const handshakeMessages: FlowMessage[] = [
  {
    from: 'browser',
    to: 'server',
    label: 'SYN',
    note: 'TCP',
    color: 'phase-transport',
    detail: 'Сначала обычное [[tcp-handshake|TCP-рукопожатие]] — его ты уже видел. TLS едет поверх готового TCP-соединения.',
  },
  {
    from: 'server',
    to: 'browser',
    label: 'SYN-ACK',
    note: 'TCP',
    color: 'phase-transport',
    detail: 'Сервер согласен. Прошёл один [[rtt|RTT]].',
  },
  {
    from: 'browser',
    to: 'server',
    label: 'ACK',
    note: 'TCP',
    color: 'phase-transport',
    detail: 'TCP готов. Браузер не ждёт ответа на ACK и сразу шлёт следующее сообщение.',
  },
  {
    from: 'browser',
    to: 'server',
    label: 'ClientHello',
    note: 'key share · SNI',
    color: 'phase-security',
    detail:
      'Браузер перечисляет шифры, которые умеет, и сразу кладёт свою «смесь красок» — **key share**. Ещё два поля: [[sni|SNI]] — имя сайта, чтобы сервер на общем IP выбрал нужный сертификат, и [[alpn|ALPN]] — каким протоколом говорить дальше (`h2` или `http/1.1`). Всё это идёт **открытым текстом**.',
  },
  {
    from: 'server',
    to: 'browser',
    label: 'ServerHello',
    note: 'key share',
    color: 'phase-security',
    detail:
      'Сервер выбирает шифр и отвечает своей смесью. Теперь у обеих сторон есть общий секрет — **всё, что дальше, зашифровано**.',
  },
  {
    from: 'server',
    to: 'browser',
    label: 'Certificate',
    note: '+ Verify + Finished',
    color: 'phase-security',
    detail:
      'В том же ответе, уже зашифрованно: [[certificate|сертификат]], подпись, доказывающая, что у сервера есть приватный ключ от него (CertificateVerify), и **Finished** — контрольная сумма всего разговора. Подменить что-то по дороге незаметно не выйдет.',
  },
  {
    from: 'browser',
    to: 'server',
    label: 'Finished + GET',
    note: 'зашифровано',
    color: 'phase-http',
    detail:
      'Браузер проверил сертификат и шлёт свой Finished, а HTTP-запрос — сразу следом. До запроса прошло **2 RTT**: один на TCP, один на TLS.',
  },
  {
    from: 'server',
    to: 'browser',
    label: '200 OK',
    note: 'зашифровано',
    color: 'success',
    detail:
      'Ответ, зашифрованный быстрым симметричным ключом. В старом TLS 1.2 рукопожатие стоило 2 RTT вместо одного. А при повторном визите TLS 1.3 умеет возобновить сессию и даже отправить запрос в самом первом сообщении — [[zero-rtt|0-RTT]].',
  },
]
