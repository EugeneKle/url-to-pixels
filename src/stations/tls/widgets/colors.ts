export interface Paint {
  id: string
  label: string
  /** theme color name */
  color: string
}

export const basePaint: Paint = { id: 'base', label: 'жёлтая', color: 'phase-security' }

export const browserPaints: Paint[] = [
  { id: 'blue', label: 'синяя', color: 'phase-browser' },
  { id: 'red', label: 'красная', color: 'phase-finale' },
  { id: 'green', label: 'зелёная', color: 'phase-transport' },
]

export const serverPaints: Paint[] = [
  { id: 'pink', label: 'розовая', color: 'phase-render' },
  { id: 'violet', label: 'фиолетовая', color: 'phase-naming' },
  { id: 'cyan', label: 'бирюзовая', color: 'phase-network' },
]

function css(paint: Paint): string {
  return `rgb(var(--v-theme-${paint.color}))`
}

/** Equal parts of every paint in the list, as a CSS color. */
export function mix(paints: Paint[]): string {
  const [first, ...rest] = [...paints].sort((a, b) => a.id.localeCompare(b.id))
  if (!first) return 'transparent'
  let result = css(first)
  rest.forEach((paint, index) => {
    const parts = index + 1
    const share = (parts / (parts + 1)) * 100
    result = `color-mix(in srgb, ${result} ${share.toFixed(3)}%, ${css(paint)})`
  })
  return result
}

/** Same multiset of paints ⇒ same color, regardless of order. */
export function recipeKey(paints: Paint[]): string {
  return paints
    .map((paint) => paint.id)
    .sort()
    .join('+')
}
