export function formatMs(value: number): string {
  if (!Number.isFinite(value)) return '—'
  if (value === 0) return '0 мс'
  if (value < 10) return `${value.toFixed(1).replace('.', ',')} мс`
  if (value < 1000) return `${Math.round(value)} мс`
  return `${(value / 1000).toFixed(2).replace('.', ',')} с`
}

export function formatBytes(value: number): string {
  if (!Number.isFinite(value)) return '—'
  if (value < 1024) return `${value} Б`
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1).replace('.', ',')} КБ`
  return `${(value / 1024 / 1024).toFixed(2).replace('.', ',')} МБ`
}

/** last path segment (or host) — enough to recognise a resource in a list */
export function shortName(href: string): string {
  try {
    const url = new URL(href)
    const segments = url.pathname.split('/').filter(Boolean)
    const last = segments[segments.length - 1]
    const name = last ? decodeURIComponent(last) : url.host + '/'
    return url.origin === location.origin ? name : `${url.host} · ${name}`
  } catch {
    return href
  }
}

export function pluralRu(count: number, one: string, few: string, many: string): string {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}
