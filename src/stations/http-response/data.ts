import { mdiLaptop, mdiServer, mdiServerNetwork } from '@mdi/js'
import type { FlowActor, FlowMessage } from '@/types'
import type { ChoiceRound, RawLine } from '@/stations/http-request/widgets/raw'

export const responseLines: RawLine[] = [
  {
    text: 'HTTP/1.1 200 OK',
    explain:
      '**Строка статуса**: версия протокола, код `200` и фраза `OK`. Программы смотрят только на число; фраза — для людей, в HTTP/2 её вообще нет.',
  },
  {
    text: 'Date: Mon, 21 Dec 2026 09:30:00 GMT',
    explain: '`Date` — когда сервер сформировал ответ. Всегда в GMT.',
  },
  {
    text: 'Content-Type: text/html; charset=utf-8',
    explain:
      '`Content-Type` — что лежит в теле: HTML в кодировке UTF-8. Браузер решает, как обращаться с телом, именно по нему, а не по расширению в адресе.',
  },
  {
    text: 'Content-Encoding: br',
    explain: '`Content-Encoding` — тело сжато Brotli. Браузер сам распакует его перед разбором.',
  },
  {
    text: 'Content-Length: 6489',
    explain: '`Content-Length` — размер тела **на проводе**, то есть уже сжатого: 6489 байт.',
  },
  {
    text: 'Cache-Control: no-cache',
    explain: '`Cache-Control` — правила хранения ответа в кэше. Подробно — в следующем уроке.',
  },
  {
    text: 'Set-Cookie: session=7f3a9c; Secure; HttpOnly; SameSite=Lax',
    explain: '`Set-Cookie` — просьба сохранить cookie и присылать её с подходящими запросами. Отсюда берётся `Cookie` из предыдущего урока.',
  },
  {
    text: 'Strict-Transport-Security: max-age=31536000',
    explain:
      'Охранный заголовок [[hsts|HSTS]]: «год ходи сюда только по HTTPS». Есть и другие, например `Content-Security-Policy` — откуда странице можно грузить скрипты.',
  },
  {
    text: '',
    explain: '**Пустая строка** — заголовки кончились, дальше тело.',
  },
  {
    text: '<!doctype html>',
    explain:
      '**Тело.** На проводе оно сжато Brotli и выглядит как двоичный шум. Здесь показано уже распакованным — как во вкладке **Response** в DevTools.',
  },
  {
    text: '<html lang="ru"><head><title>Магазин</title>…',
    explain: 'Браузер начинает разбирать HTML с первых байт, не дожидаясь конца файла.',
  },
]

const CLIENT = '4xx — ошибка клиента'
const SERVER = '5xx — ошибка сервера'
const SUCCESS = '2xx — успех'
const REDIRECT = '3xx — иди в другое место'

export const statusRounds: ChoiceRound[] = [
  {
    prompt: '`POST /orders` — заказ создан, сервер вернул его номер',
    options: ['200 OK', '201 Created', '204 No Content', '302 Found'],
    correct: 1,
    badge: SUCCESS,
    explain: '`201 Created` — «создал новый ресурс». Часто вместе с `Location` — адресом нового заказа. `200` тоже не ошибка, но `201` точнее.',
  },
  {
    prompt: 'Опечатка в адресе: `/prodcts/42`',
    options: ['400 Bad Request', '403 Forbidden', '404 Not Found', '500 Internal Server Error'],
    correct: 2,
    badge: CLIENT,
    explain: '`404` — по этому адресу ничего нет. Виноват запрос, а не сервер.',
  },
  {
    prompt: 'Ты не залогинен и запрашиваешь `/api/profile`',
    options: ['401 Unauthorized', '403 Forbidden', '404 Not Found', '400 Bad Request'],
    correct: 0,
    badge: CLIENT,
    explain: '`401` — «не знаю, кто ты: представься». Несмотря на название, речь про **аутентификацию**. После логина запрос пройдёт.',
  },
  {
    prompt: 'Ты залогинен как обычный покупатель и открываешь `/admin`',
    options: ['401 Unauthorized', '403 Forbidden', '404 Not Found', '409 Conflict'],
    correct: 1,
    badge: CLIENT,
    explain: '`403` — «знаю, кто ты, но тебе сюда нельзя». Перелогин не поможет — нужны права.',
  },
  {
    prompt: 'Сайт навсегда переехал на новый домен',
    options: ['301 Moved Permanently', '302 Found', '307 Temporary Redirect', '404 Not Found'],
    correct: 0,
    badge: REDIRECT,
    explain: '`301` — постоянный редирект. Браузер запомнит его, а поисковики перенесут рейтинг на новый адрес.',
  },
  {
    prompt: 'В коде бэкенда вылетело необработанное исключение',
    options: ['400 Bad Request', '502 Bad Gateway', '503 Service Unavailable', '500 Internal Server Error'],
    correct: 3,
    badge: SERVER,
    explain: '`500` — общее «у нас что-то сломалось». Запрос мог быть идеальным: виноват сервер.',
  },
  {
    prompt: 'Скрипт шлёт 100 запросов в секунду, сервер просит притормозить',
    options: ['403 Forbidden', '429 Too Many Requests', '503 Service Unavailable', '409 Conflict'],
    correct: 1,
    badge: CLIENT,
    explain: '`429` — лимит превышен. Часто с заголовком `Retry-After`: через сколько секунд можно снова.',
  },
  {
    prompt: '`DELETE /cart/items/5` прошёл, отвечать телом нечем',
    options: ['200 OK', '201 Created', '204 No Content', '404 Not Found'],
    correct: 2,
    badge: SUCCESS,
    explain: '`204` — успех без тела. Осторожно: `response.json()` на таком ответе выбросит ошибку — тела-то нет.',
  },
  {
    prompt: 'JSON в теле с синтаксической ошибкой — лишняя запятая',
    options: ['400 Bad Request', '422 Unprocessable Content', '500 Internal Server Error', '415 Unsupported Media Type'],
    correct: 0,
    badge: CLIENT,
    explain: '`400` — запрос нельзя даже разобрать. Если бы JSON был корректным, но с неверными данными, подошёл бы `422`.',
  },
  {
    prompt: 'JSON корректный, но в поле email нет `@`',
    options: ['400 Bad Request', '409 Conflict', '422 Unprocessable Content', '500 Internal Server Error'],
    correct: 2,
    badge: CLIENT,
    explain: '`422` — синтаксис в порядке, но данные не проходят проверку. Многие API в таком случае отвечают и `400` — оба варианта встречаются.',
  },
  {
    prompt: 'Регистрация с логином, который уже занят',
    options: ['400 Bad Request', '403 Forbidden', '409 Conflict', '422 Unprocessable Content'],
    correct: 2,
    badge: CLIENT,
    explain: '`409` — запрос конфликтует с текущим состоянием сервера: такой логин уже есть.',
  },
  {
    prompt: 'nginx на месте, а приложение за ним упало и не отвечает нормально',
    options: ['500 Internal Server Error', '502 Bad Gateway', '504 Gateway Timeout', '404 Not Found'],
    correct: 1,
    badge: SERVER,
    explain: '`502` — прокси (nginx, балансировщик) получил от сервера за собой ерунду или отказ в соединении.',
  },
  {
    prompt: 'nginx ждал ответа приложения 60 секунд и не дождался',
    options: ['408 Request Timeout', '502 Bad Gateway', '503 Service Unavailable', '504 Gateway Timeout'],
    correct: 3,
    badge: SERVER,
    explain: '`504` — прокси не дождался ответа. Ищи медленный запрос к базе или зависший сервис.',
  },
  {
    prompt: 'Сервер на плановом обслуживании, просит зайти позже',
    options: ['500 Internal Server Error', '503 Service Unavailable', '429 Too Many Requests', '404 Not Found'],
    correct: 1,
    badge: SERVER,
    explain: '`503` — временно не могу. Как и у `429`, бывает `Retry-After`.',
  },
  {
    prompt: 'Временно отправить всех со страницы распродажи на главную',
    options: ['301 Moved Permanently', '302 Found', '308 Permanent Redirect', '200 OK'],
    correct: 1,
    badge: REDIRECT,
    explain: '`302` — временный редирект. Браузер его не запоминает и в следующий раз снова спросит старый адрес.',
  },
  {
    prompt: 'API навсегда переехало, а клиенты шлют туда POST с телом',
    options: ['301 Moved Permanently', '302 Found', '303 See Other', '308 Permanent Redirect'],
    correct: 3,
    badge: REDIRECT,
    explain: '`308` — постоянный и **сохраняет метод и тело**. На `301` браузер превратил бы POST в GET и потерял тело.',
  },
  {
    prompt: 'Файл не менялся с прошлого раза — бери свою копию из кэша',
    options: ['200 OK', '204 No Content', '304 Not Modified', '302 Found'],
    correct: 2,
    badge: '3xx, но не редирект',
    explain: '`304` — ответ без тела: «у тебя уже актуальная версия». Как браузер об этом спрашивает — в уроке про кэш.',
  },
]

export const redirectActors: FlowActor[] = [
  { id: 'browser', label: 'Браузер', icon: mdiLaptop },
  { id: 'apex', label: 'shop.example', icon: mdiServer },
  { id: 'www', label: 'www.shop.example', icon: mdiServerNetwork },
]

export const redirectMessages: FlowMessage[] = [
  {
    from: 'browser',
    to: 'apex',
    label: 'TCP :80',
    note: '+1 RTT',
    color: 'phase-transport',
    detail:
      'Старая ссылка ведёт на `http://shop.example/`. Порт 80, без TLS. Современные браузеры часто сами сначала пробуют https, но `curl`, старые браузеры и встроенные WebView пройдут весь путь.',
  },
  {
    from: 'browser',
    to: 'apex',
    label: 'GET /',
    note: 'http://',
    detail: 'Запрос уходит открытым текстом.',
  },
  {
    from: 'apex',
    to: 'browser',
    label: '301',
    note: '→ https://',
    color: 'warning',
    detail: '«Переехали навсегда»: `Location: https://shop.example/`. Тела почти нет — браузеру нужен только новый адрес.',
  },
  {
    from: 'browser',
    to: 'apex',
    label: 'TCP + TLS',
    note: '+2 RTT',
    color: 'phase-security',
    detail: 'Порт 443 вместо 80 — значит, новое соединение: заново TCP-рукопожатие и TLS-рукопожатие.',
  },
  {
    from: 'browser',
    to: 'apex',
    label: 'GET /',
    note: 'https://',
  },
  {
    from: 'apex',
    to: 'browser',
    label: '301',
    note: '→ www',
    color: 'warning',
    detail: 'Сайт живёт на `www`, поэтому ещё один редирект: `Location: https://www.shop.example/`.',
  },
  {
    from: 'browser',
    to: 'www',
    label: 'TCP + TLS',
    note: 'DNS · +2 RTT',
    color: 'phase-security',
    detail:
      'Другое имя хоста: сначала [[dns|DNS]]-запрос (если `www` не в кэше), потом снова TCP и TLS. HTTP/2 иногда переиспользует старое соединение, если совпали IP и сертификат, но рассчитывать на это не стоит.',
  },
  {
    from: 'browser',
    to: 'www',
    label: 'GET /',
    note: 'www',
  },
  {
    from: 'www',
    to: 'browser',
    label: '200 OK',
    color: 'success',
    detail:
      'Наконец страница. Два редиректа стоили около 5 RTT плюс DNS: на мобильной сети с RTT 100 мс это полсекунды белого экрана. Лечение: ставить ссылки сразу на финальный адрес и включить [[hsts|HSTS]], чтобы браузер пропускал первый шаг.',
  },
]
