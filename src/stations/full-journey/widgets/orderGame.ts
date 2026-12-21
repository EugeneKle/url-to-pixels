export interface JourneyEvent {
  id: string
  text: string
}

/** In the correct order. */
export const journeyEvents: JourneyEvent[] = [
  { id: 'url', text: 'Браузер разбирает URL и проверяет HSTS' },
  { id: 'dns', text: 'DNS превращает имя в IP-адрес' },
  { id: 'tcp', text: 'TCP handshake: SYN, SYN-ACK, ACK' },
  { id: 'tls', text: 'TLS handshake: сертификат и ключи' },
  { id: 'request', text: 'Браузер отправляет GET-запрос' },
  { id: 'response', text: 'Приходит статус, заголовки и первый байт HTML' },
  { id: 'dom', text: 'Парсер строит DOM, сканер находит CSS и JS' },
  { id: 'cssom', text: 'CSSOM готов, строится render tree' },
  { id: 'paint', text: 'Layout, paint, composite — первые пиксели' },
]

const shuffledOrder = ['response', 'tls', 'paint', 'url', 'dom', 'request', 'dns', 'cssom', 'tcp']

export function shuffledEvents(): JourneyEvent[] {
  return shuffledOrder.map((id) => journeyEvents.find((event) => event.id === id)!)
}

export type Slots = (string | null)[]

export function emptySlots(): Slots {
  return journeyEvents.map(() => null)
}

/** Fills the first gap, so removing a wrong answer keeps the others in place. */
export function placeInFirstGap(slots: Slots, id: string): Slots {
  const gap = slots.indexOf(null)
  if (gap === -1) return slots
  return slots.map((value, index) => (index === gap ? id : value))
}

export function clearSlot(slots: Slots, index: number): Slots {
  return slots.map((value, itemIndex) => (itemIndex === index ? null : value))
}

/** Filled slots plus the gaps before them, and the next gap to fill. */
export function visibleSlotCount(slots: Slots): number {
  let last = -1
  slots.forEach((value, index) => {
    if (value !== null) last = index
  })
  const firstGap = slots.indexOf(null)
  return Math.max(last + 1, firstGap === -1 ? 0 : firstGap + 1)
}

export function gradeOrder(slots: Slots): boolean[] {
  return slots.map((id, index) => id !== null && journeyEvents[index]?.id === id)
}
