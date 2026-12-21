import { markRaw } from 'vue'
import { mdiCodeBraces, mdiCookieOutline, mdiServer, mdiWeb } from '@mdi/js'
import PacketFlow from '@/components/PacketFlow.vue'
import type { FlowActor, FlowMessage, Station } from '@/types'
import CacheSimulator from './widgets/CacheSimulator.vue'
import CookieLab from './widgets/CookieLab.vue'
import CorsChecker from './widgets/CorsChecker.vue'

const preflightActors: FlowActor[] = [
  { id: 'js', label: 'JS на app.example', icon: mdiCodeBraces },
  { id: 'browser', label: 'Браузер', icon: mdiWeb },
  { id: 'api', label: 'api.example', icon: mdiServer },
]

const preflightMessages: FlowMessage[] = [
  {
    from: 'js',
    to: 'browser',
    label: 'fetch PUT',
    note: 'JSON',
    detail:
      "Код вызывает `fetch('https://api.example/items', { method: 'PUT', body: JSON.stringify(item) })` с `Content-Type: application/json`. Другой [[origin]], метод `PUT` и JSON — запрос не «простой».",
  },
  {
    from: 'browser',
    to: 'api',
    label: 'OPTIONS',
    note: 'preflight',
    color: 'warning',
    detail:
      'Браузер сам, без участия JS, спрашивает разрешения:\n`Origin: https://app.example`\n`Access-Control-Request-Method: PUT`\n`Access-Control-Request-Headers: content-type`\nТела и cookie в этом запросе нет.',
  },
  {
    from: 'api',
    to: 'browser',
    label: '204',
    note: 'Allow-*',
    color: 'success',
    detail:
      'Сервер разрешает:\n`Access-Control-Allow-Origin: https://app.example`\n`Access-Control-Allow-Methods: PUT`\n`Access-Control-Allow-Headers: Content-Type`\n`Access-Control-Max-Age: 600` — 10 минут не спрашивать снова (Chrome запоминает не дольше 2 часов).',
  },
  {
    from: 'browser',
    to: 'api',
    label: 'PUT /items',
    note: 'с телом',
    detail: 'Разрешение получено — теперь уходит настоящий запрос с телом. Браузер снова добавляет `Origin`.',
  },
  {
    from: 'api',
    to: 'browser',
    label: '200 OK',
    note: 'Allow-Origin',
    color: 'success',
    detail: 'В ответе снова нужен `Access-Control-Allow-Origin`: браузер проверяет каждый ответ, а не только preflight.',
  },
  {
    from: 'browser',
    to: 'js',
    label: 'Response',
    color: 'success',
    detail:
      'JS получает данные. Не будь `Allow-Origin` в ответе — `fetch` упал бы с `TypeError: Failed to fetch`, хотя сервер уже выполнил `PUT`.',
  },
]

const station: Station = {
  id: 'caching-cookies',
  phase: 'http',
  title: 'Кэш, cookies, CORS',
  hook: 'Почему второй заход быстрее и кто что может читать',
  icon: mdiCookieOutline,
  minutes: 8,
  steps: [
    {
      id: 'why-cache',
      kind: 'text',
      title: 'Самый быстрый запрос — тот, который не отправлен',
      body: 'Логотип, шрифты, `app.js` — при втором заходе браузер не качает их заново, а берёт из [[http-cache|HTTP-кэша]]. Ноль сети, ноль [[rtt|RTT]].\n\nСколько хранить, решает сервер заголовком [[cache-control|Cache-Control]]. `Cache-Control: max-age=3600` значит: ответ **свежий** (fresh) один час. Пока свежий — браузер берёт копию молча. Потом копия **устаревшая** (stale).',
      analogy:
        'Молоко в холодильнике со сроком годности. Пока срок не вышел — пьёшь не думая. Вышел — сначала проверяешь, а не бежишь сразу в магазин.',
    },
    {
      id: 'revalidation',
      kind: 'text',
      title: 'Устарело — ещё не значит «качай заново»',
      body: 'Вместе с файлом сервер прислал [[etag|ETag]] — отпечаток версии, например `"a1b2"`. Когда копия устарела, браузер шлёт [[conditional-request|условный запрос]]: `If-None-Match: "a1b2"`.\n\nФайл тот же — сервер отвечает `304 Not Modified` без тела, и копия снова в деле. Изменился — обычный `200` с новым файлом. То же по дате делает пара `Last-Modified` → `If-Modified-Since`.',
      devtools:
        '**Network**: у таких запросов статус `304`, а в колонке Size — сотни байт вместо килобайт. В **Headers** запроса виден `If-None-Match`.',
    },
    {
      id: 'cache-sim',
      kind: 'widget',
      title: 'Из кэша, перепроверка или заново?',
      intro:
        'Настрой ответ сервера, передвинь время и нажми **Запросить снова**. Заметь: `no-cache` не запрещает кэш — он запрещает брать копию **без проверки**.',
      component: markRaw(CacheSimulator),
    },
    {
      id: 'hashed-files',
      kind: 'text',
      title: 'Зачем сборщик пишет хэш в имя файла',
      body: 'Vite выпускает `app-3f9a1c.js`: имя меняется вместе с содержимым. Значит, файл можно кэшировать надолго: `Cache-Control: max-age=31536000, immutable` — год и «не перепроверяй даже при перезагрузке». Новая версия — новое имя.\n\nА `index.html` ссылается на эти имена, поэтому его отдают с `no-cache`: список файлов всегда свежий.',
      devtools:
        '**Network**, колонка Size: `(memory cache)` или `(disk cache)` — в сеть ничего не ходило. Галочка **Disable cache** (пока открыты DevTools) и жёсткая перезагрузка `Ctrl+Shift+R` (`Cmd+Shift+R` на Mac) кэш обходят.',
    },
    {
      id: 'cdn',
      kind: 'text',
      title: 'Браузер — не единственный кэш',
      body: 'Между тобой и сервером часто стоит [[cdn|CDN]] — сеть серверов-копий по всему миру. Её кэш **общий** (shared): одну копию `logo.svg` получат тысячи людей, а до основного сервера запрос не дойдёт.\n\nПоэтому личное помечают `Cache-Control: private` — хранить только в браузере. `public` явно разрешает общий кэш, а `s-maxage` задаёт срок только для него.',
      analogy: 'Кэш браузера — твой холодильник. CDN — магазин у дома: до склада ехать не надо, но полки там общие.',
    },
    {
      id: 'quiz-no-cache',
      kind: 'quiz',
      title: 'Что значит no-cache?',
      question:
        'Файл пришёл с `Cache-Control: no-cache` и `ETag`. Через минуту ты снова открываешь страницу. Что сделает браузер?',
      options: [
        'Скачает файл целиком: `no-cache` значит «не кэшировать»',
        'Спросит сервер с `If-None-Match` и, если файл тот же, получит `304` без тела',
        'Молча возьмёт копию из кэша: минута — это немного',
        'Ничего не хранит, но возьмёт копию у CDN',
      ],
      correct: 1,
      explain:
        '`no-cache` — «храни, но перед каждым использованием перепроверяй». Копия лежит в кэше, браузер задаёт [[conditional-request|условный запрос]] и при `304` берёт её. Запрет хранить вообще — это `no-store`.',
    },
    {
      id: 'cookie',
      kind: 'text',
      title: 'Как сервер узнаёт тебя на втором запросе',
      body: '[[http|HTTP]] ничего не помнит: каждый запрос — с чистого листа. Поэтому сервер выдаёт метку: `Set-Cookie: session=abc123`. Браузер хранит эту [[cookie]] и сам добавляет `Cookie: session=abc123` к каждому подходящему запросу.\n\nСрок жизни — `Max-Age` или `Expires`; без них cookie обычно живёт до закрытия браузера. Куда отправлять — `Domain` и `Path`.',
      analogy: 'Номерок в гардеробе. Гардеробщик не помнит тебя — он помнит номер. Нет номерка — «мы не знакомы».',
      devtools:
        '**Application → Cookies**: все cookie сайта с атрибутами. В **Network** у запроса виден заголовок `Cookie`, у ответа — `Set-Cookie`.',
    },
    {
      id: 'cookie-lab',
      kind: 'widget',
      title: 'Уйдёт cookie или нет?',
      intro:
        'Сайт `https://bank.example` выдал cookie сессии. Переключай атрибуты и смотри, что меняется в каждой ситуации. Красное — дорога для подслушивания, [[xss|XSS]] или [[csrf|CSRF]], зелёное — браузер защитил.',
      component: markRaw(CookieLab),
    },
    {
      id: 'quiz-samesite',
      kind: 'quiz',
      title: 'Спасёт ли SameSite=Lax?',
      question:
        'Ты залогинен в `bank.example`, cookie сессии — `SameSite=Lax`. Сайт `evil.example` незаметно отправляет POST-форму на `bank.example/transfer`. Уйдёт ли cookie?',
      options: [
        'Да: cookie уходит с любым запросом на свой домен',
        'Да, если у cookie нет `HttpOnly`',
        'Нет, явный `Lax` исключает отправку cookie при таком межсайтовом POST',
        'Нет, потому что у POST-формы нет заголовков',
      ],
      correct: 2,
      explain:
        '`Lax` пускает cookie с чужого сайта только при переходе безопасным методом — клик по ссылке, `GET`. POST-формы и фоновые `fetch` идут без неё, и [[csrf|CSRF]] не сработает. `HttpOnly` про другое: прячет cookie от JavaScript.',
    },
    {
      id: 'same-origin',
      kind: 'text',
      title: 'Почему чужой сайт не читает твою почту',
      body: 'Ты залогинен в почте и открыл чужой сайт. Его JavaScript может отправить запрос к почте, а браузер может приложить твои cookie. Прочитай он ответ — украл бы письма.\n\nПоэтому действует [[same-origin-policy|same-origin policy]]: JS читает ответы только своего [[origin]]. Это браузер защищает **тебя**, а не сервер себя. Ослабить правило может только сервер — через [[cors|CORS]].',
      devtools:
        'Ошибка CORS видна в **Console**, а в **Network** у запроса статус `CORS error`. При этом запрос часто реально дошёл до сервера и выполнился.',
    },
    {
      id: 'preflight-flow',
      kind: 'widget',
      title: 'Сначала спросить разрешения',
      intro:
        '«Простые» запросы (`GET`, `POST` с формой или текстом, без своих заголовков) браузер шлёт сразу. Остальные — после [[preflight|preflight]], проверочного `OPTIONS`.',
      component: markRaw(PacketFlow),
      props: { actors: preflightActors, messages: preflightMessages },
    },
    {
      id: 'cors-checker',
      kind: 'widget',
      title: 'Прочитает ли JS этот ответ?',
      intro:
        'Страница `https://app.example` делает `fetch` на `https://api.example`. Настрой запрос и ответ сервера — увидишь, что решит браузер.',
      component: markRaw(CorsChecker),
    },
    {
      id: 'quiz-cors-fix',
      kind: 'quiz',
      title: 'Где чинить CORS?',
      question: '`fetch` к твоему API падает с CORS error, а в Postman тот же запрос работает. Где чинить?',
      options: [
        'Добавить `Access-Control-Allow-Origin` в заголовки запроса в `fetch`',
        "Поставить `mode: 'no-cors'` в `fetch`",
        'Нигде: Postman доказал, что API исправен, это баг браузера',
        'На сервере: отвечать с `Access-Control-Allow-Origin` (и нужными `Allow-*`) для origin фронтенда',
      ],
      correct: 3,
      explain:
        "Разрешение выдаёт сервер — заголовками ответа. Заголовок в запросе ничего не разрешает, а `mode: 'no-cors'` даст «непрозрачный» ответ, который JS всё равно не прочитает. Postman и `curl` — не браузеры, same-origin policy там нет. В разработке выручает прокси dev-сервера (`server.proxy` в Vite): запрос становится same-origin.",
    },
  ],
  takeaways: [
    'Лучший запрос — тот, которого нет: свежая копия по `max-age` не трогает сеть, а `ETag` + `304` экономит тело.',
    '`no-cache` — «храни, но перепроверяй»; «не храни» — это `no-store`.',
    'Файлы с хэшем в имени кэшируют на год, `index.html` — перепроверяют всегда.',
    'Cookie браузер прикладывает сам; `Secure`, `HttpOnly` и `SameSite` решают, куда она уйдёт и кто её прочитает.',
    'CORS защищает пользователя в браузере, а чинится заголовками на сервере.',
  ],
  terms: [
    {
      id: 'http-cache',
      term: 'HTTP-кэш',
      short: 'Хранилище ответов в браузере и по пути к серверу, чтобы повторные запросы обходились без сети или короткой проверкой.',
      more: 'Что и сколько хранить, сервер говорит заголовком Cache-Control. Пока копия свежая, браузер берёт её без сети. Устаревшую он перепроверяет условным запросом и при 304 использует снова.',
    },
    {
      id: 'cache-control',
      term: 'Cache-Control',
      short: 'Заголовок ответа: можно ли хранить ответ, в каком кэше и сколько секунд он считается свежим.',
      more: 'max-age=N — свежий N секунд. no-cache — хранить можно, но перед использованием перепроверять. no-store — не хранить вообще. private — только в браузере, public — можно и в общем кэше (CDN). immutable — не перепроверять, пока свежий.',
    },
    {
      id: 'etag',
      term: 'ETag',
      short: 'Отпечаток версии ответа: по нему сервер понимает, изменился ли файл с прошлого раза.',
      more: 'Сервер присылает ETag вместе с ответом. Браузер возвращает его в If-None-Match при перепроверке. Совпал — 304 Not Modified без тела, нет — новый 200.',
    },
    {
      id: 'conditional-request',
      term: 'Условный запрос',
      short: 'Запрос «пришли файл, только если он изменился» — с заголовком If-None-Match или If-Modified-Since.',
      more: 'Так браузер перепроверяет устаревшую копию из кэша. Если файл тот же, сервер отвечает 304 Not Modified без тела — экономится трафик, но не круг до сервера.',
    },
    {
      id: 'cdn',
      term: 'CDN',
      short: 'Content Delivery Network: сеть серверов по миру, которые хранят копии ответов ближе к пользователям.',
      more: 'Кэш CDN общий: одну копию получают многие пользователи. Поэтому персональные ответы помечают Cache-Control: private. Отдельный срок для общих кэшей задаёт s-maxage.',
    },
    {
      id: 'cookie',
      term: 'Cookie',
      short: 'Небольшая пара «имя=значение», которую сервер выдаёт через Set-Cookie, а браузер сам возвращает в заголовке Cookie.',
      more: 'Так поверх HTTP, который ничего не помнит, делают сессии и логин. Атрибуты задают срок жизни (Max-Age, Expires), адресатов (Domain, Path) и защиту (Secure, HttpOnly, SameSite).',
    },
    {
      id: 'samesite',
      term: 'SameSite',
      short: 'Атрибут cookie: отправлять ли её с запросами, которые начались на другом сайте.',
      more: 'Strict ограничивает отправку пределами сайта. Lax также допускает переход с другого сайта в основном окне безопасным методом, например GET. None вместе с Secure разрешает межсайтовую отправку, но браузер может блокировать сторонние cookie.',
    },
    {
      id: 'same-origin-policy',
      term: 'Same-origin policy',
      short: 'Правило браузера: JavaScript читает ответы только своего origin (схема + хост + порт).',
      more: 'Запрос на чужой origin отправить можно, а прочитать ответ — только если сервер разрешил это через CORS. Правило защищает пользователя: чужой сайт не прочитает данные, доступные по его cookie.',
    },
    {
      id: 'cors',
      term: 'CORS',
      short: 'Cross-Origin Resource Sharing: способ, которым сервер разрешает JS с чужого origin читать свои ответы.',
      more: 'Разрешение — заголовки ответа: Access-Control-Allow-Origin, -Methods, -Headers, -Credentials. Проверяет их браузер. Инструменты вроде curl и Postman CORS не применяют.',
    },
    {
      id: 'preflight',
      term: 'Preflight',
      short: 'Проверочный запрос OPTIONS, которым браузер спрашивает сервер, можно ли отправить «непростой» cross-origin запрос.',
      more: 'Нужен для методов вроде PUT и DELETE, своих заголовков и Content-Type вроде application/json. Ответ можно закэшировать заголовком Access-Control-Max-Age.',
    },
    {
      id: 'csrf',
      term: 'CSRF',
      short: 'Cross-Site Request Forgery: чужой сайт отправляет запрос от твоего имени, пользуясь тем, что браузер прикладывает твои cookie.',
      more: 'Например, скрытая форма переводит деньги в банке, где ты залогинен. Защита — SameSite=Lax или Strict у cookie сессии и CSRF-токены на сервере.',
    },
    {
      id: 'xss',
      term: 'XSS',
      short: 'Cross-Site Scripting: на страницу удалось внедрить чужой JavaScript, и он работает с правами сайта.',
      more: 'Такой скрипт видит DOM и может слать запросы от имени пользователя. Атрибут HttpOnly хотя бы не даёт ему прочитать cookie сессии через document.cookie.',
    },
  ],
  ready: true,
}

export default station
