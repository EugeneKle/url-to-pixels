/** Text fields accept the RichText mini-markup: `code`, **bold**. */

export interface CheatItem {
  name: string
  text: string
  /** station id to link to */
  station?: string
}

export interface CheatListBlock {
  kind: 'list'
  title?: string
  /** names are code (headers, directives, commands) */
  mono?: boolean
  /** show items as a numbered journey */
  numbered?: boolean
  items: CheatItem[]
}

export interface CheatTableBlock {
  kind: 'table'
  title?: string
  columns: string[]
  /** first cell is the row key */
  rows: string[][]
}

export interface CheatCommand {
  title: string
  unix: string
  /** omitted: same command everywhere; empty string: no Windows equivalent */
  windows?: string
  text: string
}

export interface CheatCommandsBlock {
  kind: 'commands'
  title?: string
  items: CheatCommand[]
}

export type CheatBlock = CheatListBlock | CheatTableBlock | CheatCommandsBlock

export interface CheatSection {
  id: string
  title: string
  /** @mdi/js path */
  icon: string
  /** theme color name */
  color: string
  /** stations covering the section */
  stations?: string[]
  /** one line under the panel title */
  summary?: string
  blocks: CheatBlock[]
  /** short footnote, mini-markup */
  note?: string
}
