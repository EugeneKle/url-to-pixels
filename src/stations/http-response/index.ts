import { mdiEmailArrowLeftOutline } from '@mdi/js'
import PacketFlow from '@/components/PacketFlow.vue'
import ChoiceRounds from '@/stations/http-request/widgets/ChoiceRounds.vue'
import RawMessage from '@/stations/http-request/widgets/RawMessage.vue'
import type { Station } from '@/types'
import { redirectActors, redirectMessages, responseLines, statusRounds } from './data'
import CompressionToggle from './widgets/CompressionToggle.vue'

const station: Station = {
  id: 'http-response',
  phase: 'http',
  title: 'HTTP-ответ',
  hook: 'Статусы, заголовки и тело ответа',
  icon: mdiEmailArrowLeftOutline,
  minutes: 8,
  steps: [
    {
      id: 'anatomy',
      kind: 'text',
      title: 'Как выглядит ответ?',
      body: 'Так же, как запрос, только первая строка другая — **строка статуса**: версия, [[status-code|код статуса]] и короткая фраза, например `HTTP/1.1 200 OK`.\n\nДальше знакомое: заголовки, пустая строка и **тело** — HTML, JSON, картинка, что угодно.',
      analogy: 'Ответное письмо: сверху штамп «доставлено» или «адресат не найден», ниже пометки, а внутри — сама посылка.',
    },
    {
      id: 'read-response',
      kind: 'widget',
      title: 'Разбери настоящий ответ',
      intro: 'Так сервер ответил на переход на страницу. Нажимай на строки.',
      component: RawMessage,
      props: { lines: responseLines, label: 'Строки HTTP-ответа' },
    },
    {
      id: 'classes',
      kind: 'text',
      title: 'Что говорит первая цифра?',
      body: '`1xx` — «погоди, информация». `2xx` — успех. `3xx` — иди в другое место. `4xx` — **ошибся клиент**: кривой запрос, нет прав, нет такой страницы. `5xx` — **сломался сервер**.\n\nПо первой цифре сразу видно, чей это баг: твоего кода или бэкенда.',
      analogy:
        'Окошко на почте: «вот ваша посылка» (2xx), «она в другом отделении» (3xx), «вы неправильно заполнили бланк» (4xx), «у нас сломался компьютер» (5xx).',
    },
    {
      id: 'sorter',
      kind: 'widget',
      title: 'Какой код подходит?',
      intro: 'Восемь ситуаций — выбери код. После ответа видно класс и подсказку. «Ещё раз» перемешает и даст новые ситуации.',
      component: ChoiceRounds,
      props: { rounds: statusRounds, perGame: 8, mono: true },
    },
    {
      id: 'quiz-502',
      kind: 'quiz',
      title: 'Чей это баг?',
      question: 'Фронт получил `502 Bad Gateway` от `/api/cart`. Где искать проблему в первую очередь?',
      options: [
        'В своём `fetch`: неправильно собран запрос',
        'В браузере: истёк сертификат',
        'В DNS: домен не нашёлся',
        'На стороне сервера: прокси не получил нормального ответа от приложения за ним',
      ],
      correct: 3,
      explain:
        '`5xx` — проблема серверной стороны. `502` значит: прокси на месте, а приложение за ним упало или ответило ерундой. Ошибку в запросе выдал бы `4xx`. А при сбое DNS или TLS статуса нет вовсе — `fetch` падает с `TypeError`.',
    },
    {
      id: 'redirects',
      kind: 'text',
      title: 'Как работает редирект?',
      body: '[[redirect|Редирект]] — ответ `3xx` с заголовком `Location`: новым адресом. Браузер сам делает туда **новый запрос**.\n\n`301` и `308` — переехали **навсегда**, браузер может запомнить. `302` и `307` — **временно**. Разница внутри пар: на `307` и `308` браузер повторит тот же метод и тело, а на `301` и `302` превратит POST в GET.',
    },
    {
      id: 'redirect-chain',
      kind: 'widget',
      title: 'Сколько стоит цепочка редиректов?',
      intro: 'Старая ссылка `http://shop.example` → `https://shop.example` → `https://www.shop.example`. Посчитай круги туда-обратно.',
      component: PacketFlow,
      props: { actors: redirectActors, messages: redirectMessages },
    },
    {
      id: 'quiz-308',
      kind: 'quiz',
      title: 'Какой редирект сохранит POST?',
      question:
        'API навсегда переехало с `/api/pay` на `/api/v2/pay`. Клиенты шлют туда `POST` с телом. Какой код вернуть, чтобы браузер повторил именно POST с тем же телом?',
      options: ['301', '302', '308', '303'],
      correct: 2,
      explain:
        '`308` — постоянный и сохраняет метод и тело. На `301` и `302` браузеры по историческим причинам меняют POST на GET, а `303` прямо велит пойти GET-ом. Временный брат `308` — `307`.',
    },
    {
      id: 'headers',
      kind: 'text',
      title: 'Какие заголовки ответа важны?',
      body: '`Content-Type` — [[mime-type|MIME-тип]] тела: `text/html`, `application/json`, `image/avif`. Браузер верит ему, а не расширению файла в URL.\n\n`Content-Length` — размер тела. `Location` — куда идти при редиректе. `Set-Cookie` и `Cache-Control` — про куки и кэш, их разберём в следующем уроке. Ещё есть охранные: `Content-Security-Policy` и `Strict-Transport-Security`.',
    },
    {
      id: 'quiz-mime',
      kind: 'quiz',
      title: 'Почему не применились стили?',
      question:
        'После деплоя стили пропали. В консоли: «Refused to apply style… because its MIME type (\'text/html\') is not a supported stylesheet MIME type». Что случилось?',
      options: [
        'Файл `.css` повреждён при сборке',
        'По адресу CSS сервер вернул HTML — чаще всего страницу 404 или `index.html` от SPA',
        'Браузер не поддерживает такой CSS',
        'Сервер забыл заголовок `Content-Encoding`',
      ],
      correct: 1,
      explain:
        'Браузер смотрит на `Content-Type`, а не на `.css` в адресе. Файла со старым хэшем в имени уже нет, сервер отдал вместо него HTML-заглушку — и браузер отказался считать её стилями. Проверь в Network колонку **Status** и вкладку **Response** этого файла.',
    },
    {
      id: 'compression',
      kind: 'widget',
      title: 'Как ответ худеет в разы?',
      intro:
        'Браузер в запросе перечисляет, что умеет распаковать (`Accept-Encoding`), сервер выбирает и пишет в ответе [[content-encoding|Content-Encoding]]. Выключай сжатия и меняй файл.',
      component: CompressionToggle,
    },
    {
      id: 'streaming',
      kind: 'text',
      title: 'Почему страница рисуется раньше, чем загрузилась?',
      body: 'Тело приходит **кусками**, и сервер может отдавать HTML, ещё не дописав его. Браузер разбирает первые байты сразу и уже ищет в них CSS и картинки.\n\n[[ttfb|TTFB]] — время до первого байта ответа: дорога туда-обратно плюс раздумья сервера. Большой TTFB — это белый экран, сколько файлы ни сжимай.',
      devtools:
        'Network: колонки **Status** и **Size** прямо в списке; внизу — сводка «transferred / resources».\nЗапрос → **Headers** → **Response Headers**: `Content-Type`, `Content-Encoding`.\nЗапрос → **Timing**: **Waiting for server response** — ожидание первого байта, **Content Download** — скачивание тела.',
    },
  ],
  takeaways: [
    'Ответ — это строка статуса, заголовки, пустая строка и тело.',
    '4xx — ошибка в запросе, 5xx — на сервере; нет статуса вовсе — сбой сети, DNS или TLS.',
    'Каждый редирект — новый запрос, а иногда и новые DNS, TCP и TLS.',
    'Браузер верит `Content-Type`, а не расширению файла.',
    'Сжатие согласуется через `Accept-Encoding` → `Content-Encoding`; Size в Network показывает «передано / распаковано».',
  ],
  terms: [
    {
      id: 'status-code',
      term: 'Код статуса',
      short: 'Трёхзначное число в первой строке ответа: чем закончился запрос. Первая цифра — класс.',
      more: '2xx — успех, 3xx — редирект или «бери из кэша», 4xx — ошибка клиента, 5xx — ошибка сервера. `fetch` не бросает исключение на 4xx/5xx — проверяй `response.ok`.',
    },
    {
      id: 'redirect',
      term: 'Редирект',
      short: 'Ответ 3xx с заголовком Location: «то, что ты ищешь, лежит по другому адресу».',
      more: '301/308 — навсегда, браузер может закэшировать. 302/307 — временно. 307/308 обязаны сохранить метод и тело запроса. Каждый редирект — ещё один полный запрос.',
    },
    {
      id: 'mime-type',
      term: 'MIME-тип',
      short: 'Тип содержимого в виде type/subtype: text/html, application/json, image/png.',
      more: 'Передаётся в `Content-Type`. Для скриптов и стилей браузер проверяет его строго: CSS с типом `text/html` будет отвергнут. Заголовок `X-Content-Type-Options: nosniff` запрещает браузеру угадывать тип.',
    },
    {
      id: 'content-encoding',
      term: 'Content-Encoding',
      short: 'Заголовок ответа: чем сжато тело — gzip, br или zstd. Браузер распакует его сам.',
      more: 'Сервер выбирает из списка в `Accept-Encoding`. Текст (HTML, CSS, JS, JSON) сжимается в разы, а JPEG, PNG и видео уже сжаты — их обычно отдают как есть.',
    },
    {
      id: 'ttfb',
      term: 'TTFB',
      short: 'Time To First Byte: сколько прошло до первого байта ответа.',
      more: 'В DevTools — строка «Waiting for server response» в Timing: только ожидание после отправки запроса. Метрика TTFB на web.dev считает шире — от начала навигации, вместе с редиректами, DNS и рукопожатиями.',
    },
  ],
  ready: true,
}

export default station
