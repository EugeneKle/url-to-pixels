import { mdiLinkVariant } from '@mdi/js'
import type { Station } from '@/types'
import AddressOrSearch from './widgets/AddressOrSearch.vue'
import OriginCompare from './widgets/OriginCompare.vue'
import UrlDissector from './widgets/UrlDissector.vue'

const station: Station = {
  id: 'url',
  phase: 'browser',
  title: 'Что такое URL',
  hook: 'Из каких частей состоит адрес и что браузер делает ещё до сети',
  icon: mdiLinkVariant,
  minutes: 7,
  steps: [
    {
      id: 'journey',
      kind: 'text',
      title: 'Что происходит после Enter?',
      body: 'Ты вводишь адрес, жмёшь Enter — и через долю секунды видишь страницу. За это время браузер проходит путь **URL → DNS → TCP → TLS → HTTP → отрисовка**, и мы пройдём его целиком, по одному шагу.\n\nПервая остановка — сама строка адреса.',
    },
    {
      id: 'address-or-search',
      kind: 'widget',
      title: 'Адрес это или поиск?',
      intro: 'Строка браузера — одновременно адресная и поисковая. После Enter браузер первым делом решает, что ты ввёл. Угадай, как он поступит.',
      component: AddressOrSearch,
    },
    {
      id: 'anatomy',
      kind: 'text',
      title: 'Из чего состоит URL?',
      body: '[[url|URL]] — точный адрес ресурса. Разберём `https://docs.example.com:8080/guide?lang=ru#install`:\n[[scheme]] `https` — как говорить,\n[[host]] `docs.example.com` — с кем,\n[[port]] `8080` — в какую дверь,\n[[path]] `/guide` — что взять,\n[[query-string]] `lang=ru` — с какими уточнениями,\n[[fragment]] `install` — куда прокрутить.',
      analogy: 'Почтовый адрес: способ доставки, город и дом, подъезд, квартира. А fragment — пометка «см. стр. 5» внутри письма: почта её не читает.',
    },
    {
      id: 'dissector',
      kind: 'widget',
      title: 'Разбери адрес сам',
      intro: 'Адрес разбирает настоящий `new URL()` — тот же парсер, что у браузера. Нажимай на цветные части, меняй адрес, пробуй примеры.',
      component: UrlDissector,
    },
    {
      id: 'host-and-port',
      kind: 'text',
      title: 'Хост читается справа налево',
      body: '[[host|Хост]] `docs.example.com` читают от общего к частному: `com` — зона ([[tld|TLD]]), `example` — [[domain|домен]], который купили, `docs` — поддомен, его владелец заводит сам.\n\n[[port|Порт]] обычно не пишут: для `https` он по умолчанию 443, для `http` — 80. Он есть всегда, просто скрыт.',
      devtools: "В консоли: `new URL('https://example.com:443').port` вернёт пустую строку — стандартный порт браузер просто выкидывает из адреса.",
    },
    {
      id: 'quiz-hash',
      kind: 'quiz',
      title: 'Что увидит сервер?',
      question: 'SPA с hash-роутингом. Ты обновляешь страницу `https://app.example/#/profile`. Какой путь браузер запросит у сервера?',
      options: ['`/#/profile`', '`/profile`', '`/`', 'Никакой — страница возьмётся из адресной строки'],
      correct: 2,
      explain: 'Всё после `#` — [[fragment]], он остаётся в браузере. Сервер видит только `/` и отдаёт `index.html`, а роутер уже в браузере читает `#/profile`. Поэтому hash-роутинг работает на GitHub Pages без настройки сервера — этот курс устроен именно так.',
    },
    {
      id: 'origin',
      kind: 'text',
      title: 'Origin: чей это адрес',
      body: '[[origin|Origin]] = схема + хост + порт. Путь, query и fragment в него не входят.\n\nПо origin браузер разделяет данные и права: у каждого origin свой `localStorage`, а прочитать ответ `fetch` с чужого origin можно только с его разрешения — это [[cors|CORS]]. У [[cookie|cookie]] правила похожие, но мягче — до них ещё дойдём.',
      analogy: 'Origin — это квартира: дом, подъезд, номер. Комнаты внутри (пути) — общие, а соседняя квартира — уже чужая, даже в том же доме.',
    },
    {
      id: 'origin-compare',
      kind: 'widget',
      title: 'Один origin или разные?',
      intro: 'Выбери пару или впиши свои адреса. Совпасть должны все три части.',
      component: OriginCompare,
    },
    {
      id: 'percent-encoding',
      kind: 'text',
      title: 'Пробелы и кириллица в адресе?',
      body: 'Пробел, `&`, `#` и не-латинские буквы ломают разбор URL. Поэтому их кодируют: берут байты UTF-8 и пишут каждый как `%` и два hex-символа. Это [[percent-encoding]]: пробел → `%20`, `к` → `%D0%BA`.\n\nДомены кодируют иначе — punycode: `пример.рф` уходит в сеть как `xn--e1afmkfd.xn--p1ai`.',
      devtools: "В консоли: `encodeURIComponent('кот & пёс')` → `%D0%BA%D0%BE%D1%82%20%26%20%D0%BF%D1%91%D1%81`. Обратно — `decodeURIComponent`. В разборщике на прошлых шагах нажми пример «Кириллица».",
    },
    {
      id: 'before-network',
      kind: 'text',
      title: 'Что браузер делает ещё до сети?',
      body: 'Три быстрые проверки:\n1. **Нормализует URL**: схема и хост в нижний регистр, стандартный порт прочь, кириллица в punycode.\n2. **HSTS**: если хост в списке [[hsts|HSTS]], молча меняет `http` на `https`.\n3. **Ищет готовый ответ**: в кэше или у service worker. Нашёл — сеть не нужна. Подробно — в уроке про [[http-cache|кэш]].',
      analogy: 'Перед поездкой: уточнить адрес, выбрать безопасную дорогу и заглянуть в холодильник — может, ехать вообще не нужно.',
      devtools: 'Network: строка со статусом `307 Internal Redirect` — редирект сделал сам браузер. Причина — в заголовке `Non-Authoritative-Reason`: `HSTS` или `HttpsUpgrades` (Chrome сам пробует https). В колонке Size `(disk cache)` или `(ServiceWorker)` — ответ пришёл без сети.',
    },
    {
      id: 'quiz-hsts',
      kind: 'quiz',
      title: 'Набрал http — что дальше?',
      question: 'Сайт `bank.example` уже присылал тебе заголовок `Strict-Transport-Security`. Ты набираешь `http://bank.example`. Что произойдёт?',
      options: [
        'Запрос уйдёт по HTTP, а сервер ответит редиректом на HTTPS',
        'Браузер сам заменит `http` на `https` ещё до отправки запроса',
        'Браузер покажет ошибку: адреса с `http` запрещены',
        'Браузер отправит запрос сразу по HTTP и HTTPS',
      ],
      correct: 1,
      explain: 'Запись [[hsts|HSTS]] хранится в браузере, и он переписывает адрес у себя — открытый запрос вообще не уходит, перехватить нечего. Первый вариант — классика **без** HSTS: первый запрос идёт открытым, и его можно подменить по дороге. Свежий Chrome и без HSTS сначала пробует https, но если не вышло — откатится на http или спросит тебя. HSTS такой откат запрещает.',
    },
    {
      id: 'to-dns',
      kind: 'text',
      title: 'Имя есть. А куда идти?',
      body: 'У браузера готов адрес `https://example.com/`. Но сеть доставляет данные не по именам, а по числам — [[ip-address|IP-адресам]] вроде `203.0.113.10`.\n\nВ следующем уроке узнаешь, как [[dns|DNS]] находит IP-адрес по имени сайта.',
      analogy: 'Ты знаешь, что едешь «к Пете». Но таксисту нужен точный адрес — придётся его где-то узнать.',
    },
  ],
  takeaways: [
    'Сначала браузер решает: адрес это или поисковый запрос.',
    'URL = схема, хост, порт, путь, query и fragment. Fragment на сервер не уходит.',
    'Origin = схема + хост + порт. Отличается хоть одна часть — origin чужой.',
    'Ещё до сети браузер нормализует URL, применяет HSTS и ищет ответ в кэше.',
    'Сеть понимает числа, а не имена, поэтому дальше нужен DNS.',
  ],
  terms: [
    {
      id: 'url',
      term: 'URL',
      short: 'Адрес ресурса: схема, хост, порт, путь, query string и fragment.',
      more: 'Uniform Resource Locator. Браузер разбирает его по стандарту WHATWG URL — тому же, что реализует `new URL()` в JavaScript. Части, которые не помещаются в ASCII, кодируются: путь и query — percent-encoding, домен — punycode.',
    },
    {
      id: 'scheme',
      term: 'Scheme (схема)',
      short: 'Начало URL до двоеточия: `https`, `http`, `mailto`. Говорит, каким способом получать ресурс.',
      more: 'Для веба важны две: `http` и `https`. Схема определяет и порт по умолчанию: 80 для `http`, 443 для `https`. Схема входит в origin, поэтому `http://site` и `https://site` для браузера — разные origin.',
    },
    {
      id: 'host',
      term: 'Host (хост)',
      short: 'Часть URL после `://`: имя сервера (`example.com`) или сразу IP-адрес.',
      more: 'Имя хоста браузер превращает в IP-адрес через DNS. Хост приходит на сервер в заголовке `Host` — так один сервер обслуживает много сайтов. Регистр не важен: браузер приводит хост к нижнему.',
    },
    {
      id: 'domain',
      term: 'Domain (домен)',
      short: 'Имя в DNS, например `example.com`. Читается справа налево: зона, затем имя, затем поддомены.',
      more: 'Домен второго уровня (`example.com`) покупают у регистратора. Поддомены (`docs.example.com`, `api.example.com`) владелец создаёт сам в своих DNS-записях.',
    },
    {
      id: 'path',
      term: 'Path (путь)',
      short: 'Часть URL после хоста и порта: `/guide/intro`. Указывает, какой ресурс нужен на сервере.',
      more: 'Путь не обязан соответствовать файлам на диске — его смысл определяет сервер или роутер приложения. Не-ASCII символы в пути передаются через percent-encoding.',
    },
    {
      id: 'query-string',
      term: 'Query string',
      short: 'Часть URL после `?`: пары `ключ=значение`, разделённые `&`. Уходит на сервер вместе с путём.',
      more: 'В JavaScript её удобно читать через `new URL(href).searchParams` или `URLSearchParams`. Query входит в ключ HTTP-кэша: `/a?v=1` и `/a?v=2` кэшируются отдельно.',
    },
    {
      id: 'fragment',
      term: 'Fragment (хэш)',
      short: 'Часть URL после `#`. Указывает место на странице и никогда не отправляется на сервер.',
      more: 'Браузер прокручивает страницу к элементу с таким `id`, а JS читает фрагмент через `location.hash`. Смена фрагмента не перезагружает страницу — на этом построен hash-роутинг SPA.',
    },
    {
      id: 'origin',
      term: 'Origin',
      short: 'Схема + хост + порт. Граница, по которой браузер разделяет данные и права сайтов.',
      more: '`https://shop.com` и `https://api.shop.com` — разные origin, так же как `http://shop.com` и `https://shop.com`. На origin завязаны same-origin policy, CORS, `localStorage`, разрешения вроде камеры и геолокации.',
    },
    {
      id: 'hsts',
      term: 'HSTS',
      short: 'Список хостов, которые браузер открывает только по HTTPS, даже если набрать `http://`.',
      more: 'HTTP Strict Transport Security. Сайт попадает в список, прислав по HTTPS заголовок `Strict-Transport-Security`, или заранее — через preload-список, встроенный в браузеры. Апгрейд происходит до отправки запроса, поэтому открытый HTTP-запрос не уходит вовсе.',
    },
    {
      id: 'percent-encoding',
      term: 'Percent-encoding',
      short: 'Запись «опасных» символов URL как `%` и два hex-символа на каждый байт UTF-8: пробел → `%20`.',
      more: 'Так в URL попадают пробелы, кириллица и служебные символы (`&`, `#`, `?`) внутри значений. В JS кодируют через `encodeURIComponent`, обратно — `decodeURIComponent`. Для доменов используют другой способ — punycode (`xn--…`).',
    },
  ],
  ready: true,
}

export default station
