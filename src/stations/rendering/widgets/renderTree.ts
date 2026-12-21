export type Visibility = 'shown' | 'display-none' | 'visibility-hidden'

export interface DomElement {
  id: string
  label: string
  parent: string | null
  /** hidden by the browser's own stylesheet, the learner cannot change it */
  uaHidden?: boolean
  toggle?: boolean
  initial?: Visibility
}

export interface RenderNode {
  id: string
  label: string
  depth: number
  invisible: boolean
  pseudo: boolean
}

export const domElements: DomElement[] = [
  { id: 'html', label: 'html', parent: null },
  { id: 'head', label: 'head', parent: 'html', uaHidden: true },
  { id: 'title', label: 'title', parent: 'head' },
  { id: 'link', label: 'link', parent: 'head' },
  { id: 'body', label: 'body', parent: 'html' },
  { id: 'header', label: 'header', parent: 'body', toggle: true },
  { id: 'h1', label: 'h1', parent: 'header' },
  { id: 'tip', label: 'p.tip', parent: 'body', toggle: true },
  { id: 'modal', label: 'div.modal', parent: 'body', toggle: true, initial: 'display-none' },
  { id: 'button', label: 'button', parent: 'modal' },
  { id: 'script', label: 'script', parent: 'body', uaHidden: true },
]

/** Pseudo-elements exist only in the render tree, never in the DOM. */
const pseudoElements: { id: string; label: string; parent: string }[] = [
  { id: 'h1-before', label: 'h1::before', parent: 'h1' },
]

export function initialVisibility(): Record<string, Visibility> {
  return Object.fromEntries(domElements.filter((el) => el.toggle).map((el) => [el.id, el.initial ?? 'shown']))
}

export function nextVisibility(value: Visibility): Visibility {
  if (value === 'shown') return 'display-none'
  if (value === 'display-none') return 'visibility-hidden'
  return 'shown'
}

export function depthOf(id: string): number {
  let depth = 0
  let parent = domElements.find((el) => el.id === id)?.parent ?? null
  while (parent) {
    depth += 1
    parent = domElements.find((el) => el.id === parent)?.parent ?? null
  }
  return depth
}

export function buildRenderTree(styles: Record<string, Visibility>): RenderNode[] {
  const excluded = new Set<string>()
  const invisible = new Set<string>()
  const result: RenderNode[] = []

  for (const el of domElements) {
    const own = styles[el.id] ?? 'shown'
    const parentExcluded = el.parent !== null && excluded.has(el.parent)
    if (parentExcluded || el.uaHidden || own === 'display-none') {
      excluded.add(el.id)
      continue
    }
    // visibility is inherited, display: none is not but removes the whole subtree
    const hidden = own === 'visibility-hidden' || (el.parent !== null && invisible.has(el.parent))
    if (hidden) invisible.add(el.id)
    const depth = depthOf(el.id)
    result.push({ id: el.id, label: el.label, depth, invisible: hidden, pseudo: false })
    for (const pseudo of pseudoElements.filter((item) => item.parent === el.id)) {
      result.push({ id: pseudo.id, label: pseudo.label, depth: depth + 1, invisible: hidden, pseudo: true })
    }
  }
  return result
}
