export interface RawLine {
  /** exact text of the line; empty string = the blank separator line */
  text: string
  /** mini-markup shown when the line is selected */
  explain: string
}

export interface ChoiceRound {
  /** mini-markup situation */
  prompt: string
  options: string[]
  correct: number
  /** mini-markup, shown after the pick */
  explain: string
  /** short tag shown after the pick, e.g. «4xx — ошибка клиента» */
  badge?: string
}

export function shuffled<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    const swap = result[i] as T
    result[i] = result[j] as T
    result[j] = swap
  }
  return result
}
