import type { GlossaryTerm } from '@/glossary'
import type { Station } from '@/types'
import url from './url'
import dns from './dns'
import ip from './ip'
import udpTcp from './udp-tcp'
import tcp from './tcp'
import tls from './tls'
import httpRequest from './http-request'
import httpResponse from './http-response'
import cachingCookies from './caching-cookies'
import httpVersions from './http-versions'
import rendering from './rendering'
import fullJourney from './full-journey'

export const stations: Station[] = [
  url,
  dns,
  ip,
  udpTcp,
  tcp,
  tls,
  httpRequest,
  httpResponse,
  cachingCookies,
  httpVersions,
  rendering,
  fullJourney,
]

const stationsById = new Map(stations.map((station) => [station.id, station]))

if (import.meta.env.DEV) {
  for (const station of stations) {
    const stepIds = new Set<string>()
    for (const step of station.steps) {
      if (stepIds.has(step.id)) console.warn(`[stations] ${station.id}: duplicate step id "${step.id}"`)
      stepIds.add(step.id)
      if (step.kind === 'quiz' && !(step.correct >= 0 && step.correct < step.options.length)) {
        console.warn(`[stations] ${station.id}/${step.id}: "correct" is out of range`)
      }
    }
    if (station.steps.length === 0) console.warn(`[stations] ${station.id}: no steps`)
  }
}

export function getStation(id: string): Station | undefined {
  return stationsById.get(id)
}

export function nextStation(id: string): Station | undefined {
  const index = stations.findIndex((station) => station.id === id)
  return index === -1 ? undefined : stations[index + 1]
}

function collectTerms(): GlossaryTerm[] {
  const byId = new Map<string, GlossaryTerm>()
  for (const station of stations) {
    for (const term of station.terms) {
      if (byId.has(term.id)) {
        if (import.meta.env.DEV) console.warn(`[stations] term "${term.id}" is defined more than once`)
        continue
      }
      byId.set(term.id, { ...term, stationId: station.id })
    }
  }
  return [...byId.values()].sort((a, b) => a.term.localeCompare(b.term, 'ru', { sensitivity: 'base' }))
}

export const allTerms: GlossaryTerm[] = collectTerms()

export const termsById: ReadonlyMap<string, GlossaryTerm> = new Map(allTerms.map((term) => [term.id, term]))
