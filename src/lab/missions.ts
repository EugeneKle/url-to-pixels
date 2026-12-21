export type CommandOs = 'unix' | 'windows'

export interface MissionCommand {
  unix: string
  windows: string
}

export interface Mission {
  id: string
  title: string
  /** where to click, mini-markup */
  where?: string
  commands?: MissionCommand[]
  /** what to look for, mini-markup */
  look: string
  /** small print: installation or browser caveats */
  note?: string
  station: string
}

export const missions: Mission[] = [
  {
    id: 'network-timing',
    title: 'Разложи загрузку по фазам',
    where: 'DevTools (F12) → **Network** → обнови страницу → кликни первый запрос (документ) → вкладка **Timing**.',
    look: 'Строки `DNS Lookup`, `Initial connection`, `SSL`, `Waiting for server response` (это TTFB) и `Content Download`. Сравни с водопадом из первого эксперимента.',
    station: 'full-journey',
  },
  {
    id: 'protocol-column',
    title: 'Включи колонку Protocol',
    where: '**Network** → правый клик по заголовку таблицы → поставь галочку **Protocol**.',
    look: 'Значения `h2`, `h3` или `http/1.1`. Открой google.com: при первом визите может быть `h2`, а потом `h3` — про HTTP/3 браузер узнаёт из заголовка `Alt-Svc`.',
    station: 'http-versions',
  },
  {
    id: 'disable-cache',
    title: 'Кэш выключен и включён',
    where: '**Network** → галочка **Disable cache** → обнови страницу. Сними галочку → обнови ещё раз.',
    look: 'Во втором случае в колонке Size появятся `(memory cache)` и `(disk cache)`, а у проверенных файлов — статус `304`. Галочка действует, только пока DevTools открыты.',
    station: 'caching-cookies',
  },
  {
    id: 'curl-verbose',
    title: 'Подслушай разговор через curl',
    commands: [{ unix: 'curl -v https://example.com -o /dev/null', windows: 'curl.exe -v https://example.com -o NUL' }],
    look: '`Connected to …` — TCP-соединение готово. Строки про TLS и `ALPN` — рукопожатие и выбор h2. Строки с `>` — твой запрос, с `<` — заголовки ответа.',
    note: 'В PowerShell `curl` — это другая команда, поэтому пиши именно `curl.exe`.',
    station: 'tls',
  },
  {
    id: 'curl-head',
    title: 'Только заголовки: редирект на HTTPS',
    commands: [
      { unix: 'curl -sI http://github.com', windows: 'curl.exe -sI http://github.com' },
      { unix: 'curl -sI https://github.com', windows: 'curl.exe -sI https://github.com' },
    ],
    look: 'По http:// сервер отвечает `301` и `Location: https://…` — так сайты уводят на HTTPS. По https:// найди `cache-control`, `content-type` и `strict-transport-security`.',
    station: 'http-response',
  },
  {
    id: 'dns-lookup',
    title: 'Спроси DNS напрямую',
    commands: [
      { unix: 'dig example.com', windows: 'Resolve-DnsName example.com' },
      { unix: 'dig +short AAAA example.com', windows: 'nslookup -type=AAAA example.com' },
    ],
    look: 'В `ANSWER SECTION` у dig (в Windows — таблица с колонкой `TTL`) — запись `A`: IP-адрес и TTL в секундах. Повтори через минуту: если ответ из кэша резолвера, TTL станет меньше.',
    note: 'Нет dig? В Linux он в пакете dnsutils (или bind-utils), в macOS есть сразу.',
    station: 'dns',
  },
  {
    id: 'traceroute',
    title: 'Пройди маршрут пакета',
    commands: [{ unix: 'traceroute example.com', windows: 'tracert example.com' }],
    look: 'Каждая строка — один роутер (hop) по пути. `* * *` — роутер промолчал, это нормально. Смотри, где время резко растёт: там пакет уходит далеко.',
    note: 'В Linux может понадобиться пакет traceroute — или запусти tracepath. Некоторые сети такие запросы режут.',
    station: 'ip',
  },
  {
    id: 'openssl',
    title: 'Посмотри сертификат глазами TLS',
    commands: [
      {
        unix: 'openssl s_client -connect example.com:443 -servername example.com </dev/null',
        windows: 'openssl s_client -connect example.com:443 -servername example.com',
      },
    ],
    look: 'В `Certificate chain`: `s:` — кому выдан, `i:` — кто выдал (CA). Ниже — версия TLS, шифр и `Verify return code: 0 (ok)`: цепочка проверена. Флаг `-servername` — это SNI.',
    note: 'В Windows openssl есть в Git Bash (Git for Windows); выход — Ctrl+C.',
    station: 'tls',
  },
  {
    id: 'net-internals',
    title: 'Загляни в DNS-кэш Chrome',
    where: 'Скопируй адрес и вставь в адресную строку Chrome (в Edge — `edge://net-internals/#dns`).',
    commands: [{ unix: 'chrome://net-internals/#dns', windows: 'chrome://net-internals/#dns' }],
    look: 'Найди адрес по имени через Lookup, потом нажми **Clear host cache**. Следующая загрузка сайта снова заплатит за DNS — проверь это во вкладке Timing.',
    station: 'dns',
  },
  {
    id: 'cookies',
    title: 'Рассмотри cookies',
    where: 'Открой сайт, где ты залогинен → DevTools → **Application** → Storage → **Cookies** → выбери сайт. В Firefox — вкладка **Storage**.',
    look: 'Колонки `HttpOnly`, `Secure`, `SameSite`, `Expires / Max-Age`. Cookie с `Session` вместо даты живёт до закрытия браузера.',
    station: 'caching-cookies',
  },
  {
    id: 'performance',
    title: 'Сними запись отрисовки',
    where: 'DevTools → **Performance** → кнопка **Record and reload** (круглая стрелка).',
    look: 'В дорожке Main найди `Parse HTML`, `Evaluate Script`, `Recalculate Style`, `Layout`, `Paint`. На дорожке Timings — отметки FCP, LCP, DCL и L.',
    station: 'rendering',
  },
]

export function detectOs(): CommandOs {
  const data = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData
  const platform = data?.platform || navigator.platform || navigator.userAgent
  return /win/i.test(platform) ? 'windows' : 'unix'
}
