# Как писать станцию

Правила для всех, кто добавляет контент (человек или агент). Контракт типов — `src/types.ts`, пример всех видов шагов — история файла `src/stations/url/index.ts`.

## Для кого

Фронтенд-разработчик уровня middle. Vue, DevTools, `fetch` знает хорошо. Сети — почти с нуля: слова «TCP», «DNS», «TLS» слышал, как устроено — не знает. У него СДВГ, поэтому форма важнее объёма.

## Форма (СДВГ-правила)

- **Один шаг — одна мысль.** Текст шага — до 50–60 слов. Если не влезает — это два шага.
- **Заголовок шага** — вопрос или короткое утверждение («Зачем вообще нужен DNS?»), не название главы.
- **Сначала зачем и аналогия из жизни, потом термин.** Термин — на английском, как в DevTools и документации (SYN, TTL, handshake), пояснение по-русски.
- **Руками, а не глазами.** Минимум каждый третий шаг — интерактив. Виджет должен требовать действия (нажми, выбери, подвигай, введи) и сразу показывать результат.
- **Крючок для фронтендера.** Где это видно в DevTools / терминале и какой баг или тормоз это объясняет — поле `devtools`.
- **Вопросы вперемешку с материалом**, а не пачкой в конце. Вопрос проверяет понимание («что будет, если…»), а не память на цифры. Неправильные варианты — правдоподобные заблуждения; `explain` объясняет, почему верный верен.
- Без стен текста, без вложенных списков, без «как мы уже знаем», без воды и восклицаний. Обращение на «ты».
- Станция: **8–12 шагов**, из них **2–3 quiz** и **минимум 2 собственных интерактивных виджета**; где есть обмен сообщениями — ещё и общий `PacketFlow`. `minutes` — честная оценка (5–8). `takeaways` — 3–5 коротких выводов. `hook` — одна строка-тизер. В конце ставь `ready: true`.

## Точность

- Это учебник: факты должны быть верными и актуальными (TLS 1.3, HTTP/3, современное поведение браузеров). Не уверен — проверь по спецификации/MDN, а не выдумывай.
- Упрощать можно, врать нельзя. Если упрощаешь — так и скажи одной фразой («на самом деле чуть сложнее: …»).
- Числа (порты, размеры, лимиты) — только те, в которых уверен.

## Словарь

Каждая станция объявляет термины, которые вводит, в `terms`. В тексте ссылайся на термин как `[[id]]` или `[[id|текст]]` — в том числе на термины других станций (пока чужая станция не готова, ссылка покажется обычным текстом). Один термин — один владелец:

| Станция | Термины (id) |
| --- | --- |
| `url` | `url`, `scheme`, `host`, `domain`, `path`, `query-string`, `fragment`, `origin`, `hsts` |
| `dns` | `dns`, `resolver`, `dns-record`, `dns-ttl`, `authoritative-server`, `root-server`, `tld`, `dns-cache`, `cname` |
| `ip` | `ip-address`, `ipv4`, `ipv6`, `packet`, `router`, `hop`, `ip-ttl`, `nat`, `encapsulation`, `tcp-ip-model`, `osi`, `mtu`, `isp` |
| `udp-tcp` | `port`, `udp`, `tcp`, `datagram`, `segment`, `socket` |
| `tcp` | `tcp-handshake`, `syn`, `ack`, `seq-number`, `retransmission`, `rtt`, `latency`, `congestion-control`, `keep-alive`, `fin` |
| `tls` | `tls`, `https`, `encryption`, `symmetric-key`, `public-key`, `certificate`, `ca`, `tls-handshake`, `sni`, `alpn`, `mitm` |
| `http-request` | `http`, `http-method`, `http-header`, `request-body`, `idempotent`, `host-header`, `user-agent`, `content-type` |
| `http-response` | `status-code`, `redirect`, `content-encoding`, `mime-type`, `ttfb` |
| `caching-cookies` | `http-cache`, `cache-control`, `etag`, `conditional-request`, `cookie`, `samesite`, `cors`, `preflight`, `cdn` |
| `http-versions` | `http1`, `http2`, `http3`, `quic`, `multiplexing`, `head-of-line-blocking`, `hpack`, `zero-rtt`, `alt-svc` |
| `rendering` | `dom`, `cssom`, `render-tree`, `layout`, `paint`, `compositing`, `critical-rendering-path`, `render-blocking`, `async-defer`, `preload-scanner`, `fcp`, `lcp`, `reflow` |
| `full-journey` | `navigation-timing`, `waterfall` |

Нужен термин не из таблицы — добавляй в свою станцию с новым уникальным id. `short` — одно предложение до ~20 слов, `more` — 2–4 предложения.

## Код

- Станция живёт в `src/stations/<id>/`: `index.ts` (default export `Station`), виджеты в `widgets/*.vue`, данные при желании в отдельных `.ts`. Реестр `src/stations/index.ts` и общие файлы не трогаются.
- `<script setup lang="ts">`, Composition API, strict TS. В шаблоне пропсы через `props.x`. Composable возвращает объект из ref/computed. `shallowRef`, где глубокая реактивность не нужна. Без `v-html`. Комментарий — максимум одна короткая строка и только про неочевидное ограничение.
- Импорты через алиас: `@/types`, `@/components/PacketFlow.vue`, `@/components/RichText.vue` (проп `text`, опционально `inline`), `@/components/NoteBlock.vue` (пропсы `label`, `icon?`, `color?`).
- Никаких новых пакетов. Анимации — CSS/SVG, с уважением к `prefers-reduced-motion`.
- Виджет читаем и удобен на ширине 360px и на десктопе (колонка контента ~760px), в тёмной и светлой теме, управляется с клавиатуры, у кнопок-иконок есть `aria-label`.
- В `PacketFlow` подписи на стрелках короткие (1–3 слова), подробности — в `note` и `detail`.

### Vuetify 4 (не как v3)

- Весь CSS Vuetify лежит в `@layer`. Любой обычный CSS, включая `<style scoped>`, **побеждает утилитарные классы**: если в scoped задан `padding`, `pa-4` на том же элементе молча не сработает.
- Типографика MD3: `text-display-*`, `text-headline-large|medium|small`, `text-title-*`, `text-body-*`, `text-label-*`. Классов `text-h1…h6`, `text-subtitle-*`, `text-body-1/2`, `text-caption`, `text-overline` больше нет. `text-medium-emphasis`, `font-weight-*` есть.
- Глобального сброса `margin` нет: у `p`, `ul`, `h*` браузерные отступы — сбрасывай сам. Elevation только 0–5. Кнопки не uppercase.
- Брейкпоинты: `md` = 840, `lg` = 1145. `VRow`/`VCol` на `gap`; пропсов `dense`, `align`, `justify` нет.
- Цвета темы (работают как `color="…"` и как `rgb(var(--v-theme-<name>))` в обеих темах): `primary`, `secondary`, `tertiary`, `success`, `error`, `warning`, `info`, `surface`, `surface-light`, `surface-bright`, `background`, `phase-browser`, `phase-naming`, `phase-network`, `phase-transport`, `phase-security`, `phase-http`, `phase-render`, `phase-finale`. Полупрозрачный оттенок: `color-mix(in srgb, rgb(var(--v-theme-x)) 12%, transparent)`. Цвета вне темы не хардкодить.
- Иконки: `import { mdiFoo } from '@mdi/js'` и `<v-icon :icon="mdiFoo" />`. Строки `mdi-…` не работают.
- Плеер оборачивает виджет в `[data-widget]`, поэтому ←/→/Enter внутри виджета шаг не переключают.
- Не уверен в пропсе или компоненте — смотри типы в `node_modules/vuetify`, а не вспоминай v3.
