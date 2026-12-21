# От URL до пикселей

Интерактивный курс о том, что происходит между вводом адреса в браузере и отрисовкой страницы:
URL, DNS, IP, UDP/TCP, TLS/HTTPS, HTTP, кэш, HTTP/1.1–2–3 и рендеринг.
Одна мысль на экран, что-то кликабельное почти на каждом шаге, прогресс сохраняется в браузере.

Стек: Vue 3, Vuetify 4, vue-router, TypeScript, Vite. Статический сайт для GitHub Pages.

## Запуск

```bash
corepack enable
yarn install
yarn dev        # локальная разработка
yarn typecheck  # проверка типов
yarn build      # сборка в dist/
yarn preview    # посмотреть сборку
```

Пуш в `main` собирает и публикует сайт через `.github/workflows/deploy.yml`
(в настройках репозитория: Settings → Pages → Source: GitHub Actions).

## Как устроен контент

- `src/types.ts` — контракт: `Station`, `Step` (`text` / `widget` / `quiz`), `Term`, `FlowActor`, `FlowMessage`.
- `src/stations/<id>/index.ts` — одна станция, `export default` объекта `Station`.
  Виджеты станции кладутся рядом, в ту же папку.
- `src/stations/index.ts` — реестр и порядок станций, словарь `allTerms`. Его не нужно менять при наполнении станции.
- `src/phases.ts` — фазы пути (название и цвет).
- `src/components/PacketFlow.vue` — общий анимированный «диаграмма-обмен сообщениями» для DNS, TCP, TLS, HTTP.

### Мини-разметка в текстах

Работает в `body`, `analogy`, `devtools`, `intro`, `question`, вариантах ответа, `explain`, `takeaways` и `detail` у PacketFlow.

| Запись | Результат |
| --- | --- |
| `**жирный**` | **жирный** |
| `` `код` `` | `код` |
| `[[tcp-handshake]]` | термин из словаря (всплывашка с определением) |
| `[[tcp-handshake\|рукопожатие]]` | тот же термин, но с другим текстом |
| пустая строка | новый абзац |
| перевод строки | перенос строки |

Неизвестный id термина выводится обычным текстом, в dev-режиме — предупреждение в консоли.

## Как добавить или наполнить станцию

1. Отредактируйте `src/stations/<id>/index.ts`: шаги, `takeaways` (3–5 пунктов), `terms`, затем `ready: true`.
2. Id шагов должны быть уникальны в станции, id терминов — во всём курсе (kebab-case).
3. Виджет — обычный Vue-компонент; передаётся в шаг как `component`, его пропсы — в `props`.
4. Новая станция целиком: создайте папку и добавьте импорт в массив `stations` в `src/stations/index.ts`.

Прогресс хранится в `localStorage` под ключом `url-to-pixels:progress:v1`; сбросить можно в меню (⋮) в шапке.
