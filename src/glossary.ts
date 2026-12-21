import type { InjectionKey } from 'vue'
import type { Term } from '@/types'

export interface GlossaryTerm extends Term {
  /** station where the term first appears */
  stationId: string
}

export const glossaryKey: InjectionKey<ReadonlyMap<string, GlossaryTerm>> = Symbol('glossary')
