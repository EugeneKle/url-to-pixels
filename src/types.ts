import type { Component } from 'vue'

export type PhaseId = 'browser' | 'naming' | 'network' | 'transport' | 'security' | 'http' | 'render' | 'finale'

export interface Term {
  /** kebab-case, globally unique, e.g. 'tcp-handshake' */
  id: string
  term: string
  /** one sentence, up to ~20 words */
  short: string
  more?: string
}

interface StepBase {
  /** unique within the station */
  id: string
  title: string
}

export interface TextStep extends StepBase {
  kind: 'text'
  /** mini-markup, see RichText */
  body: string
  /** everyday analogy, shown in a highlighted block */
  analogy?: string
  selfCheck?: { question: string; answer: string }
  /** where to see this in browser DevTools / terminal */
  devtools?: string
}

export interface WidgetStep extends StepBase {
  kind: 'widget'
  component: Component
  props?: Record<string, unknown>
  /** one or two sentences above the widget, mini-markup */
  intro?: string
}

export interface QuizStep extends StepBase {
  kind: 'quiz'
  question: string
  options: string[]
  /** index into options */
  correct: number
  /** shown after answering, mini-markup */
  explain: string
}

export type Step = TextStep | WidgetStep | QuizStep

export interface Station {
  id: string
  phase: PhaseId
  title: string
  /** one-line teaser shown on the map */
  hook: string
  /** icon path from @mdi/js */
  icon: string
  minutes: number
  steps: Step[]
  /** 3–5 bullets shown on the finish screen */
  takeaways: string[]
  terms: Term[]
  /** false while the station is a stub */
  ready: boolean
}

export interface FlowActor {
  id: string
  label: string
  /** @mdi/js path */
  icon?: string
}

export interface FlowMessage {
  /** actor id */
  from: string
  /** actor id */
  to: string
  /** short, shown on the arrow, e.g. 'SYN' */
  label: string
  /** mini-markup explanation shown below the diagram when this message is current */
  detail?: string
  /** theme color name */
  color?: string
  /** packet is dropped halfway (for retransmission demos) */
  lost?: boolean
  /** tiny text under the label, e.g. 'seq=100' */
  note?: string
}
