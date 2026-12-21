export type Encoding = 'gzip' | 'br' | 'zstd'

export const encodings: Encoding[] = ['gzip', 'br', 'zstd']

/** Server's own preference, best first. */
const serverPreference: Encoding[] = ['br', 'zstd', 'gzip']

export interface Resource {
  id: string
  file: string
  mime: string
  /** bytes after decompression */
  size: number
  /** approximate compressed sizes; absent = server does not compress this type */
  compressed?: Record<Encoding, number>
}

export const resources: Resource[] = [
  {
    id: 'js',
    file: 'app.js',
    mime: 'text/javascript; charset=utf-8',
    size: 512_000,
    compressed: { gzip: 148_000, zstd: 136_000, br: 124_000 },
  },
  {
    id: 'jpg',
    file: 'photo.jpg',
    mime: 'image/jpeg',
    size: 820_000,
  },
]

export interface Negotiation {
  encoding: Encoding | null
  transferred: number
  reason: string
}

export function negotiate(resource: Resource, accepted: readonly Encoding[]): Negotiation {
  if (!resource.compressed) {
    return {
      encoding: null,
      transferred: resource.size,
      reason: 'JPEG уже сжат внутри себя — gzip выиграл бы пару процентов ценой процессора. Сервер шлёт как есть.',
    }
  }
  const choice = serverPreference.find((encoding) => accepted.includes(encoding))
  if (!choice) {
    return {
      encoding: null,
      transferred: resource.size,
      reason: 'Браузер не умеет ни одного сжатия, которое знает сервер, — приходится слать без сжатия.',
    }
  }
  return {
    encoding: choice,
    transferred: resource.compressed[choice],
    reason: `Сервер выбрал лучшее из того, что ты умеешь: ${choice}. Порядок предпочтений — дело сервера.`,
  }
}

export function formatKb(bytes: number): string {
  return `${Math.round(bytes / 1000)} kB`
}

/** Pure transfer time on a link of the given speed, without RTT. */
export function transferMs(bytes: number, megabits = 10): number {
  return Math.round((bytes * 8) / (megabits * 1000))
}
