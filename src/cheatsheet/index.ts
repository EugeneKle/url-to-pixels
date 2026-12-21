import { cacheControl, cookies, cors } from '@/cheatsheet/caching'
import { commands } from '@/cheatsheet/commands'
import { headers, methods, statusCodes } from '@/cheatsheet/http'
import { journey } from '@/cheatsheet/journey'
import { dnsRecords, layers, ports, transports } from '@/cheatsheet/network'
import { pipeline, scripts, vitals } from '@/cheatsheet/rendering'
import type { CheatBlock, CheatSection } from '@/cheatsheet/types'
import { httpVersions } from '@/cheatsheet/versions'

export const sections: CheatSection[] = [
  journey,
  layers,
  transports,
  ports,
  dnsRecords,
  methods,
  statusCodes,
  headers,
  cacheControl,
  cookies,
  cors,
  httpVersions,
  pipeline,
  scripts,
  vitals,
  commands,
]

export function normalize(text: string): string {
  return text.replace(/[`*]/g, '').toLocaleLowerCase('ru').replace(/ё/g, 'е')
}

function matches(needle: string, ...texts: (string | undefined)[]): boolean {
  return texts.some((text) => text !== undefined && normalize(text).includes(needle))
}

function filterBlock(block: CheatBlock, needle: string): CheatBlock | null {
  if (matches(needle, block.title)) return block
  switch (block.kind) {
    case 'list': {
      const items = block.items.filter((item) => matches(needle, item.name, item.text))
      return items.length ? { ...block, items } : null
    }
    case 'table': {
      const rows = block.rows.filter((row) => row.some((cell) => matches(needle, cell)))
      return rows.length ? { ...block, rows } : null
    }
    case 'commands': {
      const items = block.items.filter((item) => matches(needle, item.title, item.unix, item.windows, item.text))
      return items.length ? { ...block, items } : null
    }
  }
}

export function blockSize(block: CheatBlock): number {
  return block.kind === 'table' ? block.rows.length : block.items.length
}

/** whole section when its title matches, otherwise only the matching rows; null when nothing matches */
export function filterSection(section: CheatSection, rawQuery: string): CheatSection | null {
  const needle = normalize(rawQuery.trim())
  if (!needle) return section
  if (matches(needle, section.title, section.summary)) return section
  const blocks = section.blocks.map((block) => filterBlock(block, needle)).filter((block): block is CheatBlock => block !== null)
  if (blocks.length) return { ...section, blocks }
  return matches(needle, section.note) ? section : null
}
