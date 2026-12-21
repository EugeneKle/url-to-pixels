export type InlineNode =
  | { type: 'text'; text: string }
  | { type: 'code'; text: string }
  | { type: 'bold'; children: InlineNode[] }
  | { type: 'term'; id: string; text?: string }
  | { type: 'break' }

export type Paragraph = InlineNode[]

/** Syntax is documented in README; unclosed markers stay literal text. */
export function parseRichText(source: string): Paragraph[] {
  return source
    .replace(/\r\n?/g, '\n')
    .split(/\n[ \t]*\n+/)
    .map((block) => block.trim())
    .filter((block) => block.length > 0)
    .map((block) => parseInline(block, true))
}

function parseInline(source: string, allowBold: boolean): InlineNode[] {
  const nodes: InlineNode[] = []
  let buffer = ''
  let i = 0

  const flush = () => {
    if (buffer) {
      nodes.push({ type: 'text', text: buffer })
      buffer = ''
    }
  }

  while (i < source.length) {
    const char = source[i]

    if (char === '`') {
      const end = source.indexOf('`', i + 1)
      if (end > i + 1) {
        flush()
        nodes.push({ type: 'code', text: source.slice(i + 1, end) })
        i = end + 1
        continue
      }
    }

    if (allowBold && source.startsWith('**', i)) {
      const end = findClosingBold(source, i + 2)
      if (end > i + 2) {
        flush()
        nodes.push({ type: 'bold', children: parseInline(source.slice(i + 2, end), false) })
        i = end + 2
        continue
      }
    }

    if (source.startsWith('[[', i)) {
      const end = source.indexOf(']]', i + 2)
      if (end > i + 2) {
        const inner = source.slice(i + 2, end)
        const pipe = inner.indexOf('|')
        const id = (pipe === -1 ? inner : inner.slice(0, pipe)).trim()
        const text = pipe === -1 ? undefined : inner.slice(pipe + 1).trim() || undefined
        if (id) {
          flush()
          nodes.push(text === undefined ? { type: 'term', id } : { type: 'term', id, text })
          i = end + 2
          continue
        }
      }
    }

    if (char === '\n') {
      flush()
      nodes.push({ type: 'break' })
      i += 1
      continue
    }

    buffer += char
    i += 1
  }

  flush()
  return nodes
}

// `**` inside inline code must not close the bold run
function findClosingBold(source: string, from: number): number {
  let i = from
  while (i < source.length) {
    if (source[i] === '`') {
      const end = source.indexOf('`', i + 1)
      if (end !== -1) {
        i = end + 1
        continue
      }
    }
    if (source.startsWith('**', i)) return i
    i += 1
  }
  return -1
}
