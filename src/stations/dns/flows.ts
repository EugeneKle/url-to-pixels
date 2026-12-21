import { mdiEarth, mdiLaptop, mdiServer, mdiServerNetwork, mdiWeb } from '@mdi/js'
import type { FlowActor, FlowMessage } from '@/types'

export const actors: FlowActor[] = [
  { id: 'browser', label: 'Браузер', icon: mdiLaptop },
  { id: 'resolver', label: 'Резолвер', icon: mdiServerNetwork },
  { id: 'root', label: 'Root', icon: mdiEarth },
  { id: 'tld', label: '.com', icon: mdiWeb },
  { id: 'auth', label: 'Сервер домена', icon: mdiServer },
]

export const coldLookup: FlowMessage[] = [
  {
    from: 'browser',
    to: 'resolver',
    label: 'какой IP?',
    note: 'example.com',
    detail: 'Кэши браузера и ОС пусты. Браузер (через ОС) задаёт [[resolver|резолверу]] один вопрос: «какой IP у `example.com`?» — UDP-пакет на порт 53. Это **рекурсивный** запрос: «найди и принеси готовый ответ».',
  },
  {
    from: 'resolver',
    to: 'root',
    label: 'какой IP?',
    note: 'example.com',
    detail: 'Резолвер начинает с вершины — [[root-server|корневого сервера]]. Адреса корневых серверов зашиты в каждый резолвер.',
  },
  {
    from: 'root',
    to: 'resolver',
    label: 'спроси .com',
    color: 'secondary',
    note: 'NS для .com',
    detail: 'Корневой сервер не знает IP сайта, но знает, кто отвечает за зону `.com`. Это **referral** — «тебе туда». Резолвер запомнит его надолго и в следующий раз корень пропустит.',
  },
  {
    from: 'resolver',
    to: 'tld',
    label: 'какой IP?',
    note: 'example.com',
    detail: 'Тот же вопрос — серверу зоны [[tld|.com]].',
  },
  {
    from: 'tld',
    to: 'resolver',
    label: 'спроси сервер домена',
    color: 'secondary',
    note: 'NS домена',
    detail: 'Сервер `.com` знает, какие серверы отвечают за `example.com`: владелец указал их у регистратора, когда покупал домен.',
  },
  {
    from: 'resolver',
    to: 'auth',
    label: 'какой IP?',
    note: 'example.com',
    detail: 'Третий вопрос — [[authoritative-server|авторитетному серверу]] домена. Только он знает точный ответ.',
  },
  {
    from: 'auth',
    to: 'resolver',
    label: 'A 203.0.113.10',
    color: 'success',
    note: 'TTL 3600',
    detail: 'Ответ: [[dns-record|запись]] A с IP и [[dns-ttl|TTL]] — сколько секунд ответ можно хранить в кэше. `203.0.113.10` — условный адрес из диапазона для примеров.',
  },
  {
    from: 'resolver',
    to: 'browser',
    label: '203.0.113.10',
    color: 'success',
    note: 'TTL 3600',
    detail: 'Резолвер кладёт ответ в [[dns-cache|кэш]] и отдаёт браузеру. Восемь сообщений — обычно десятки миллисекунд. Хорошо, что такой холодный путь бывает редко.',
  },
]

export const warmLookup: FlowMessage[] = [
  {
    from: 'browser',
    to: 'browser',
    label: 'в кэше? нет',
    color: 'warning',
    detail: 'Ты сюда ещё не ходил: в кэше браузера и ОС пусто.',
  },
  {
    from: 'browser',
    to: 'resolver',
    label: 'какой IP?',
    note: 'example.com',
    detail: 'Тот же вопрос тому же [[resolver|резолверу]], тоже UDP на порт 53.',
  },
  {
    from: 'resolver',
    to: 'resolver',
    label: 'в кэше? да',
    color: 'success',
    note: 'осталось 1800 с',
    detail: 'Коллега открывал `example.com` полчаса назад. Прошло 1800 секунд из 3600 — ответ ещё годен. Root, `.com` и сервер домена не нужны.',
  },
  {
    from: 'resolver',
    to: 'browser',
    label: '203.0.113.10',
    color: 'success',
    note: 'TTL 1800',
    detail: 'Резолвер отдаёт ответ с **оставшимся** TTL — 1800, а не 3600. Два сообщения вместо восьми: ответ приходит в разы быстрее.',
  },
]
