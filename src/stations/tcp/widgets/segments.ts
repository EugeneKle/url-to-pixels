export interface Segment {
  seq: number
  text: string
  length: number
}

const PAYLOADS = ['<!doctype html>', '<html>', '<body>', '<h1>Hi!</h1>', '</body></html>']
export const FIRST_SEQ = 1

export function buildSegments(payloads: string[], firstSeq: number): Segment[] {
  const encoder = new TextEncoder()
  let seq = firstSeq
  return payloads.map((text) => {
    const length = encoder.encode(text).length
    const segment = { seq, text, length }
    seq += length
    return segment
  })
}

export const SEGMENTS = buildSegments(PAYLOADS, FIRST_SEQ)

/** the order segments "arrived" in */
export const DEFAULT_ARRIVAL = [3, 0, 4, 2, 1]

export function shuffled(count: number, random: () => number = Math.random): number[] {
  const order = Array.from({ length: count }, (_, index) => index)
  do {
    for (let index = order.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(random() * (index + 1))
      ;[order[index], order[swap]] = [order[swap] as number, order[index] as number]
    }
  } while (count > 1 && order.every((value, index) => value === index))
  return order
}

export function lastByte(segment: Segment): number {
  return segment.seq + segment.length - 1
}
