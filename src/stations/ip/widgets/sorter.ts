export interface SorterCategory {
  id: string
  label: string
  /** theme color name */
  color: string
}

export interface SorterItem {
  id: string
  /** mini-markup */
  label: string
  /** category id */
  answer: string
  /** mini-markup, shown after the pick */
  explain: string
}

export function countCorrect(items: SorterItem[], picks: ReadonlyMap<string, string>): number {
  return items.filter((item) => picks.get(item.id) === item.answer).length
}
