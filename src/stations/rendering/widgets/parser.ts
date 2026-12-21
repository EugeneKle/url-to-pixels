export type ResourceId = 'css' | 'js' | 'img'
export type ResourceState = 'idle' | 'loading' | 'waiting' | 'done' | 'executed'
export type ParserState = 'running' | 'blocked' | 'done'
export type RenderState = 'nothing' | 'blocked' | 'allowed' | 'painted'

export interface DomNode {
  id: string
  label: string
  depth: number
  text?: boolean
}

export interface ParserFrame {
  line: number
  add: DomNode[]
  parser: ParserState
  render: RenderState
  resources: Record<ResourceId, ResourceState>
  event?: 'DOMContentLoaded' | 'load'
  /** mini-markup */
  text: string
}

export const htmlLines = [
  '<!doctype html>',
  '<html>',
  '<head>',
  '  <link rel="stylesheet" href="style.css">',
  '  <title>Котики</title>',
  '</head>',
  '<body>',
  '  <h1>Привет</h1>',
  '  <script src="app.js"></script>',
  '  <p>Мяу</p>',
  '  <img src="cat.jpg">',
  '</body>',
  '</html>',
]

export const resourceFiles: Record<ResourceId, string> = { css: 'style.css', js: 'app.js', img: 'cat.jpg' }

const none: Record<ResourceId, ResourceState> = { css: 'idle', js: 'idle', img: 'idle' }

export const parserFrames: ParserFrame[] = [
  {
    line: 0,
    add: [{ id: 'document', label: 'document', depth: 0 }],
    parser: 'running',
    render: 'nothing',
    resources: none,
    text: 'Пришли первые байты. `<!doctype html>` включает стандартный режим. Корень дерева — `document`.',
  },
  {
    line: 1,
    add: [{ id: 'html', label: 'html', depth: 1 }],
    parser: 'running',
    render: 'nothing',
    resources: none,
    text: 'Токен `<html>` → узел `html`. Каждый открывающий тег становится узлом [[dom]].',
  },
  {
    line: 2,
    add: [{ id: 'head', label: 'head', depth: 2 }],
    parser: 'running',
    render: 'nothing',
    resources: none,
    text: '`<head>` — ещё один узел, вложенный в `html`.',
  },
  {
    line: 3,
    add: [{ id: 'link', label: 'link', depth: 3 }],
    parser: 'running',
    render: 'blocked',
    resources: { css: 'loading', js: 'idle', img: 'idle' },
    text: 'Стиль! `style.css` начал качаться, а парсер **идёт дальше**: CSS не останавливает разбор. Зато рисовать теперь нельзя, пока он не придёт.',
  },
  {
    line: 4,
    add: [
      { id: 'title', label: 'title', depth: 3 },
      { id: 'title-text', label: 'Котики', depth: 4, text: true },
    ],
    parser: 'running',
    render: 'blocked',
    resources: { css: 'loading', js: 'idle', img: 'idle' },
    text: 'Текст внутри тега — отдельный текстовый узел.',
  },
  {
    line: 6,
    add: [{ id: 'body', label: 'body', depth: 2 }],
    parser: 'running',
    render: 'blocked',
    resources: { css: 'loading', js: 'idle', img: 'idle' },
    text: '`</head>` закрыл голову, `<body>` открыл тело.',
  },
  {
    line: 7,
    add: [
      { id: 'h1', label: 'h1', depth: 3 },
      { id: 'h1-text', label: 'Привет', depth: 4, text: true },
    ],
    parser: 'running',
    render: 'blocked',
    resources: { css: 'loading', js: 'idle', img: 'idle' },
    text: 'Заголовок уже в DOM, но экран пустой: `style.css` ещё в пути.',
  },
  {
    line: 8,
    add: [{ id: 'script', label: 'script', depth: 3 }],
    parser: 'blocked',
    render: 'blocked',
    resources: { css: 'loading', js: 'loading', img: 'loading' },
    text: 'Обычный `<script>`: парсер **встал**. Пока он ждёт, [[preload-scanner|preload scanner]] заглянул вперёд и уже качает `cat.jpg`.',
  },
  {
    line: 8,
    add: [],
    parser: 'blocked',
    render: 'blocked',
    resources: { css: 'loading', js: 'waiting', img: 'loading' },
    text: '`app.js` скачан, но не запускается: ждёт `style.css`. Скрипт может спросить стили (`getComputedStyle`), и ответ должен быть точным.',
  },
  {
    line: 8,
    add: [],
    parser: 'running',
    render: 'allowed',
    resources: { css: 'done', js: 'executed', img: 'loading' },
    text: 'Пришёл `style.css` → готов [[cssom]]. Теперь `app.js` выполнился, парсер поехал дальше, а рисовать больше ничто не мешает.',
  },
  {
    line: 9,
    add: [
      { id: 'p', label: 'p', depth: 3 },
      { id: 'p-text', label: 'Мяу', depth: 4, text: true },
    ],
    parser: 'running',
    render: 'painted',
    resources: { css: 'done', js: 'executed', img: 'loading' },
    text: 'Где-то здесь браузер рисует первый кадр: заголовок и абзац. Это [[fcp|First Contentful Paint]].',
  },
  {
    line: 10,
    add: [{ id: 'img', label: 'img', depth: 3 }],
    parser: 'running',
    render: 'painted',
    resources: { css: 'done', js: 'executed', img: 'loading' },
    text: '`<img>` попал в DOM, а картинка уже давно качается — спасибо сканеру. Парсер её не ждёт.',
  },
  {
    line: 12,
    add: [],
    parser: 'done',
    render: 'painted',
    resources: { css: 'done', js: 'executed', img: 'loading' },
    event: 'DOMContentLoaded',
    text: 'Документ разобран, DOM готов → событие `DOMContentLoaded`. Картинка ещё в пути.',
  },
  {
    line: 12,
    add: [],
    parser: 'done',
    render: 'painted',
    resources: { css: 'done', js: 'executed', img: 'done' },
    event: 'load',
    text: 'Пришла `cat.jpg` → событие `load`: загружено всё. Отрисовать её браузер может и чуть позже.',
  },
]

export function domAt(frameIndex: number): DomNode[] {
  return parserFrames.slice(0, frameIndex + 1).flatMap((frame) => frame.add)
}
