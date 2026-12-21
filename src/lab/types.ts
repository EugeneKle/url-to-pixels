export interface Fact {
  label: string
  value: string
  /** one short line under the value */
  hint?: string
  /** render the value in a monospace font */
  mono?: boolean
  /** theme color name for the value */
  color?: string
}
