export type ScriptMode = 'plain' | 'async' | 'defer' | 'module'

export type SegmentKind = 'parse' | 'wait' | 'download' | 'exec'

export interface Segment {
  start: number
  end: number
  kind: SegmentKind
  label?: string
}

export interface TimelineRow {
  id: 'parse' | 'download' | 'exec'
  label: string
  segments: Segment[]
}

export interface ScriptTimeline {
  rows: TimelineRow[]
  dcl: number
  tag: string
  /** mini-markup */
  note: string
}

/** Axis length shared by all modes, so bars visibly move when switching. */
export const TIMELINE_SCALE = 160

const SCRIPT_AT = 20
const PARSE_TOTAL = 100
const DOWNLOAD = 40
const EXEC = 15

function rows(parse: Segment[], download: Segment[], exec: Segment[]): TimelineRow[] {
  return [
    { id: 'parse', label: 'Разбор HTML', segments: parse },
    { id: 'download', label: 'Скачивание', segments: download },
    { id: 'exec', label: 'Выполнение', segments: exec },
  ]
}

export function scriptTimeline(mode: ScriptMode): ScriptTimeline {
  const downloadEnd = SCRIPT_AT + DOWNLOAD
  switch (mode) {
    case 'plain': {
      const resume = downloadEnd + EXEC
      const dcl = resume + (PARSE_TOTAL - SCRIPT_AT)
      return {
        tag: '<script src="app.js">',
        rows: rows(
          [
            { start: 0, end: SCRIPT_AT, kind: 'parse' },
            { start: SCRIPT_AT, end: resume, kind: 'wait', label: 'стоит' },
            { start: resume, end: dcl, kind: 'parse' },
          ],
          [{ start: SCRIPT_AT, end: downloadEnd, kind: 'download' }],
          [{ start: downloadEnd, end: resume, kind: 'exec' }],
        ),
        dcl,
        note: 'Парсер стоит всё время скачивания и выполнения. `DOMContentLoaded` — позже всех.',
      }
    }
    case 'async': {
      const parsedBefore = downloadEnd
      const resume = downloadEnd + EXEC
      const dcl = resume + (PARSE_TOTAL - parsedBefore)
      return {
        tag: '<script async src="app.js">',
        rows: rows(
          [
            { start: 0, end: parsedBefore, kind: 'parse' },
            { start: parsedBefore, end: resume, kind: 'wait', label: 'пауза' },
            { start: resume, end: dcl, kind: 'parse' },
          ],
          [{ start: SCRIPT_AT, end: downloadEnd, kind: 'download' }],
          [{ start: downloadEnd, end: resume, kind: 'exec' }],
        ),
        dcl,
        note: 'Качается параллельно, а выполняется **сразу как скачался** — прерывая парсер. Порядок между `async`-скриптами не гарантирован, а выполниться он может и до, и после `DOMContentLoaded`.',
      }
    }
    case 'defer': {
      const execEnd = PARSE_TOTAL + EXEC
      return {
        tag: '<script defer src="app.js">',
        rows: rows(
          [{ start: 0, end: PARSE_TOTAL, kind: 'parse' }],
          [{ start: SCRIPT_AT, end: downloadEnd, kind: 'download' }],
          [{ start: PARSE_TOTAL, end: execEnd, kind: 'exec' }],
        ),
        dcl: execEnd,
        note: 'Качается параллельно, выполняется **после разбора** всего HTML, по порядку появления, и только потом — `DOMContentLoaded`.',
      }
    }
    case 'module': {
      const mainEnd = SCRIPT_AT + 25
      const depsEnd = mainEnd + 25
      const execEnd = PARSE_TOTAL + EXEC
      return {
        tag: '<script type="module" src="app.js">',
        rows: rows(
          [{ start: 0, end: PARSE_TOTAL, kind: 'parse' }],
          [
            { start: SCRIPT_AT, end: mainEnd, kind: 'download', label: 'app.js' },
            { start: mainEnd, end: depsEnd, kind: 'download', label: 'import' },
          ],
          [{ start: PARSE_TOTAL, end: execEnd, kind: 'exec' }],
        ),
        dcl: execEnd,
        note: 'Ведёт себя как `defer`, но сначала догружает свои `import` — весь граф модулей. С атрибутом `async` модуль ведёт себя как `async`.',
      }
    }
  }
}
