import type { ChoiceRound, RawLine } from './widgets/raw'

export const getRequestLines: RawLine[] = [
  {
    text: 'GET /catalog?page=2 HTTP/1.1',
    explain:
      '**Строка запроса** из трёх слов: метод `GET` («дай»), цель `/catalog?page=2` (путь и query — домена здесь нет) и версия `HTTP/1.1`.',
  },
  {
    text: 'Host: shop.example',
    explain: '`Host` — имя сайта. Домен из адресной строки едет сюда, а не в первую строку.',
  },
  {
    text: 'User-Agent: Mozilla/5.0 (X11; Linux x86_64) … Chrome/… Safari/537.36',
    explain:
      '[[user-agent|User-Agent]] — браузер представляется. «Mozilla» и «Safari» в строке Chrome — наследие старых войн браузеров: так сайты не отказывали «незнакомцу».',
  },
  {
    text: 'Accept: text/html,application/xhtml+xml,…;q=0.8',
    explain: '`Accept` — какие форматы ответа подойдут. Для перехода на страницу браузер просит прежде всего HTML.',
  },
  {
    text: 'Accept-Language: ru,en;q=0.9',
    explain: '`Accept-Language` — языки по предпочтению. `q=0.9` — «английский тоже подойдёт, но чуть хуже».',
  },
  {
    text: 'Accept-Encoding: gzip, deflate, br, zstd',
    explain: '`Accept-Encoding` — какие сжатия браузер умеет распаковать. Как сервер выбирает сжатие, узнаешь в уроке «HTTP-ответ».',
  },
  {
    text: 'Cookie: session=7f3a9c',
    explain: '`Cookie` — то, что сервер раньше просил запомнить, например номер сессии. Браузер подставляет его сам.',
  },
  {
    text: '',
    explain: '**Пустая строка** — конец заголовков. У GET тела нет, так что запрос на этом закончен.',
  },
]

export const headerRounds: ChoiceRound[] = [
  {
    prompt: 'Сказать серверу, какой из сотни сайтов на этом IP тебе нужен',
    options: ['Origin', 'Host', 'Referer', 'User-Agent'],
    correct: 1,
    explain: '`Host: shop.example`. Без него сервер с общим IP не знал бы, чью страницу отдать.',
  },
  {
    prompt: 'Предупредить, что в теле лежит JSON',
    options: ['Accept', 'Content-Length', 'Content-Type', 'Accept-Encoding'],
    correct: 2,
    explain: '`Content-Type` описывает **то, что ты шлёшь**. `Accept` — то, что хочешь получить в ответ.',
  },
  {
    prompt: 'Передать токен, который фронт получил при логине и хранит сам',
    options: ['Authorization', 'Cookie', 'Origin', 'Accept'],
    correct: 0,
    explain: '`Authorization: Bearer …` добавляешь в `fetch` сам. `Cookie` браузер ведёт сам, без твоего кода.',
  },
  {
    prompt: 'Сообщить, что браузер умеет распаковывать `br` и `gzip`',
    options: ['Content-Encoding', 'Accept', 'Accept-Language', 'Accept-Encoding'],
    correct: 3,
    explain: '`Accept-Encoding` — в запросе. Сервер ответит `Content-Encoding` — каким сжатием он воспользовался.',
  },
  {
    prompt: 'Вернуть серверу сессию, которую он сам выдал раньше',
    options: ['Set-Cookie', 'Cookie', 'Authorization', 'Host'],
    correct: 1,
    explain: 'Сервер выдаёт куку заголовком ответа `Set-Cookie`, а браузер возвращает её в запросах заголовком `Cookie`.',
  },
  {
    prompt: 'Попросить страницу на русском, если она есть',
    options: ['Accept-Language', 'Content-Type', 'Accept', 'User-Agent'],
    correct: 0,
    explain: '`Accept-Language: ru,en;q=0.9`. Браузер берёт его из языков в настройках.',
  },
  {
    prompt: 'Сказать, с какой страницы пользователь пришёл по ссылке',
    options: ['Origin', 'Location', 'Referer', 'Host'],
    correct: 2,
    explain: '`Referer` — полный адрес предыдущей страницы (или его часть, по политике сайта). Пишется с одной «r» — историческая опечатка.',
  },
  {
    prompt: 'Сказать, с какого сайта отправлен запрос, — чтобы сервер решил, пускать ли его',
    options: ['Referer', 'Cookie', 'Host', 'Origin'],
    correct: 3,
    explain: '`Origin` — только схема, домен и порт, без пути. На нём держится CORS — разберём в уроке про кэш и куки.',
  },
  {
    prompt: 'Назвать браузер и операционную систему',
    options: ['Host', 'User-Agent', 'Accept', 'Origin'],
    correct: 1,
    explain: '`User-Agent`. По нему раньше угадывали мобильную версию; сейчас лучше медиазапросы и feature detection.',
  },
  {
    prompt: 'Попросить ответ в JSON, а не в HTML',
    options: ['Content-Type', 'Accept-Encoding', 'Accept', 'Accept-Language'],
    correct: 2,
    explain: '`Accept: application/json` — «хочу вот такой формат». Сервер может и отказать с `406`, но обычно просто отдаёт что умеет.',
  },
  {
    prompt: 'Сообщить, сколько байт в теле запроса',
    options: ['Content-Length', 'Content-Type', 'Accept', 'Host'],
    correct: 0,
    explain: '`Content-Length` — размер в байтах. По нему сервер понимает, где тело заканчивается. Браузер считает его сам.',
  },
]
