import { mdiPaletteOutline, mdiScriptTextOutline, mdiSpeedometer } from '@mdi/js'
import type { CheatSection } from '@/cheatsheet/types'

export const pipeline: CheatSection = {
  id: 'rendering',
  title: 'Конвейер отрисовки',
  icon: mdiPaletteOutline,
  color: 'phase-render',
  stations: ['rendering'],
  summary: 'Как байты HTML и CSS становятся пикселями',
  blocks: [
    {
      kind: 'list',
      numbered: true,
      items: [
        { name: 'Parse HTML → DOM', text: 'дерево элементов; парсер останавливают обычные `<script>`' },
        { name: 'Parse CSS → CSSOM', text: 'дерево стилей; CSS блокирует отрисовку, пока не скачан' },
        { name: 'Style', text: 'для каждого видимого элемента считаются итоговые стили (render tree)' },
        { name: 'Layout', text: 'геометрия: где каждый блок и какого он размера' },
        { name: 'Paint', text: 'список команд рисования: фоны, текст, тени — по слоям' },
        { name: 'Composite', text: 'слои складываются в кадр, часто на GPU' },
      ],
    },
    {
      kind: 'table',
      title: 'Что запускает изменение CSS',
      columns: ['Меняешь', 'Пересчёт', 'Примеры'],
      rows: [
        ['геометрию', 'Layout → Paint → Composite', '`width`, `height`, `margin`, `padding`, `top`, `font-size`, `display`'],
        ['только вид', 'Paint → Composite', '`color`, `background`, `box-shadow`, `visibility`'],
        ['transform и opacity', 'только Composite (если элемент на своём слое)', '`transform`, `opacity`'],
      ],
    },
  ],
  note: 'Чтение `offsetHeight` или `getBoundingClientRect()` сразу после записи стилей заставляет браузер посчитать layout немедленно — это layout thrashing.',
}

export const scripts: CheatSection = {
  id: 'scripts',
  title: 'async, defer, module',
  icon: mdiScriptTextOutline,
  color: 'phase-render',
  stations: ['rendering'],
  summary: 'Когда выполнится скрипт и блокирует ли он HTML',
  blocks: [
    {
      kind: 'table',
      columns: ['Тег', 'Блокирует парсер', 'Когда выполнится', 'Порядок', 'DOMContentLoaded ждёт'],
      rows: [
        ['`<script>`', 'да', 'сразу, как скачается', 'как в HTML', 'да'],
        ['`<script async>`', 'нет (только пока выполняется)', 'как только скачается', 'не гарантирован', 'нет'],
        ['`<script defer>`', 'нет', 'после разбора HTML', 'как в HTML', 'да'],
        ['`<script type="module">`', 'нет', 'после разбора HTML, как defer', 'как в HTML', 'да'],
        ['`<script type="module" async>`', 'нет', 'как только скачается вместе с импортами', 'не гарантирован', 'нет'],
      ],
    },
  ],
  note: '`defer` работает только для внешних скриптов (с `src`). Модули отложены всегда, даже встроенные.',
}

export const vitals: CheatSection = {
  id: 'web-vitals',
  title: 'Core Web Vitals',
  icon: mdiSpeedometer,
  color: 'phase-finale',
  stations: ['rendering', 'full-journey'],
  summary: '«Хорошо» — для 75% визитов',
  blocks: [
    {
      kind: 'list',
      mono: true,
      items: [
        { name: 'LCP ≤ 2,5 с', text: 'Largest Contentful Paint: когда отрисован самый большой элемент экрана' },
        { name: 'INP ≤ 200 мс', text: 'Interaction to Next Paint: как быстро страница отзывается на клики; с 2024 вместо FID' },
        { name: 'CLS ≤ 0,1', text: 'Cumulative Layout Shift: насколько всё прыгает при загрузке' },
      ],
    },
    {
      kind: 'list',
      title: 'Вспомогательные',
      mono: true,
      items: [
        { name: 'TTFB ≤ 0,8 с', text: 'Time to First Byte: от начала навигации до первого байта ответа' },
        { name: 'FCP ≤ 1,8 с', text: 'First Contentful Paint: первый текст или картинка на экране' },
      ],
    },
  ],
}
