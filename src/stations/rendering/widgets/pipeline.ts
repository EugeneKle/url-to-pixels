export type Stage = 'style' | 'layout' | 'paint' | 'composite'
export type ChangeId = 'width' | 'color' | 'transform' | 'opacity' | 'thrash'

export const stages: { id: Stage; label: string }[] = [
  { id: 'style', label: 'Style' },
  { id: 'layout', label: 'Layout' },
  { id: 'paint', label: 'Paint' },
  { id: 'composite', label: 'Composite' },
]

export interface BoxState {
  wide: boolean
  colored: boolean
  moved: boolean
  faded: boolean
}

export interface ChangeResult {
  box: BoxState
  /** how many times each stage runs in this frame; 0 = skipped */
  runs: Record<Stage, number>
  code: string
  cost: { label: string; color: string }
  /** mini-markup */
  text: string
}

export const changes: { id: ChangeId; label: string }[] = [
  { id: 'width', label: 'ширина' },
  { id: 'color', label: 'цвет' },
  { id: 'transform', label: 'transform' },
  { id: 'opacity', label: 'opacity' },
  { id: 'thrash', label: 'цикл: запись + чтение' },
]

export const initialBox: BoxState = { wide: false, colored: false, moved: false, faded: false }

const THRASH_ITERATIONS = 100

export function applyChange(box: BoxState, change: ChangeId): ChangeResult {
  switch (change) {
    case 'width': {
      const wide = !box.wide
      return {
        box: { ...box, wide },
        runs: { style: 1, layout: 1, paint: 1, composite: 1 },
        code: `box.style.width = '${wide ? 150 : 100}px'`,
        cost: { label: 'дорого', color: 'error' },
        text: 'Геометрия поменялась — сосед сдвинулся. Браузер заново считает [[layout|layout]], перерисовывает и склеивает кадр: **весь конвейер**.',
      }
    }
    case 'color': {
      const colored = !box.colored
      return {
        box: { ...box, colored },
        runs: { style: 1, layout: 0, paint: 1, composite: 1 },
        code: `box.style.background = '${colored ? 'teal' : 'violet'}'`,
        cost: { label: 'средне', color: 'warning' },
        text: 'Размеры те же, поэтому layout пропущен. Но пиксели другие — нужен [[paint|paint]].',
      }
    }
    case 'transform': {
      const moved = !box.moved
      return {
        box: { ...box, moved },
        runs: { style: 1, layout: 0, paint: 0, composite: 1 },
        code: `box.style.transform = '${moved ? 'translateX(48px)' : 'none'}'`,
        cost: { label: 'дёшево', color: 'success' },
        text: 'Коробка уехала, а сосед остался на месте: `transform` не влияет на layout. Готовый слой просто сдвигается при [[compositing|композитинге]].',
      }
    }
    case 'opacity': {
      const faded = !box.faded
      return {
        box: { ...box, faded },
        runs: { style: 1, layout: 0, paint: 0, composite: 1 },
        code: `box.style.opacity = '${faded ? 0.35 : 1}'`,
        cost: { label: 'дёшево', color: 'success' },
        text: 'Прозрачность меняет композитор, когда склеивает слои: ни layout, ни paint.',
      }
    }
    case 'thrash': {
      const wide = !box.wide
      return {
        box: { ...box, wide },
        runs: { style: THRASH_ITERATIONS, layout: THRASH_ITERATIONS, paint: 1, composite: 1 },
        code: `for (const el of list) {\n  el.style.width = box.offsetWidth + 'px'\n}`,
        cost: { label: 'очень дорого', color: 'error' },
        text: `Каждое чтение \`offsetWidth\` после записи заставляет посчитать layout **прямо сейчас**. ${THRASH_ITERATIONS} элементов — ${THRASH_ITERATIONS} пересчётов за один кадр: [[reflow|layout thrashing]].`,
      }
    }
  }
}
