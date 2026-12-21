import { computed, shallowRef } from 'vue'
import { getStation, stations } from '@/stations'

export type StationStatus = 'not-started' | 'in-progress' | 'done'

export interface QuizRecord {
  /** the very first answer was correct */
  firstTry: boolean
  /** answered correctly or the answer was revealed */
  solved: boolean
}

export interface StationProgress {
  visited: string[]
  quiz: Record<string, QuizRecord>
  completed: boolean
}

export interface Position {
  stationId: string
  stepId: string
}

interface ProgressData {
  version: 1
  stations: Record<string, StationProgress>
  last: Position | null
}

export interface StationState {
  status: StationStatus
  visitedCount: number
  total: number
}

export interface ContinueTarget {
  stationId: string
  stepIndex: number
}

const STORAGE_KEY = 'url-to-pixels:progress:v1'

function emptyData(): ProgressData {
  return { version: 1, stations: {}, last: null }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// a damaged entry is dropped on its own, so one bad record never wipes the whole course
function sanitizeStation(value: unknown): StationProgress | null {
  if (!isObject(value)) return null
  const quiz: Record<string, QuizRecord> = {}
  if (isObject(value.quiz)) {
    for (const [stepId, record] of Object.entries(value.quiz)) {
      if (isObject(record) && typeof record.firstTry === 'boolean' && typeof record.solved === 'boolean') {
        quiz[stepId] = { firstTry: record.firstTry, solved: record.solved }
      }
    }
  }
  return {
    visited: Array.isArray(value.visited) ? value.visited.filter((id): id is string => typeof id === 'string') : [],
    quiz,
    completed: value.completed === true,
  }
}

function parse(raw: string): ProgressData | null {
  const value: unknown = JSON.parse(raw)
  if (!isObject(value) || value.version !== 1 || !isObject(value.stations)) return null
  const result = emptyData()
  for (const [stationId, entry] of Object.entries(value.stations)) {
    const station = sanitizeStation(entry)
    if (station) result.stations[stationId] = station
  }
  const last = value.last
  if (isObject(last) && typeof last.stationId === 'string' && typeof last.stepId === 'string') {
    result.last = { stationId: last.stationId, stepId: last.stepId }
  }
  return result
}

function load(): ProgressData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyData()
    const data = parse(raw)
    if (data) return data
  } catch {
    // corrupted JSON or storage unavailable — fall through to a clean state
  }
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // storage unavailable
  }
  return emptyData()
}

const state = shallowRef<ProgressData>(load())

// another tab saved progress: adopt it, otherwise this tab's next write would erase that tab's steps
window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY || event.key === null) state.value = load()
})

function commit(next: ProgressData) {
  state.value = next
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // storage full or unavailable — progress lives for this session only
  }
}

function stationProgress(stationId: string): StationProgress {
  return state.value.stations[stationId] ?? { visited: [], quiz: {}, completed: false }
}

function updateStation(stationId: string, update: (current: StationProgress) => StationProgress, last?: Position) {
  const current = state.value
  commit({
    ...current,
    stations: { ...current.stations, [stationId]: update(stationProgress(stationId)) },
    last: last ?? current.last,
  })
}

function visitStep(stationId: string, stepId: string) {
  const current = stationProgress(stationId)
  const position = { stationId, stepId }
  const last = state.value.last
  if (current.visited.includes(stepId) && last?.stationId === stationId && last.stepId === stepId) return
  updateStation(
    stationId,
    (progress) => ({
      ...progress,
      visited: progress.visited.includes(stepId) ? progress.visited : [...progress.visited, stepId],
    }),
    position,
  )
}

function answerQuiz(stationId: string, stepId: string, correct: boolean) {
  updateStation(stationId, (progress) => {
    const record = progress.quiz[stepId]
    const next: QuizRecord = record
      ? { firstTry: record.firstTry, solved: record.solved || correct }
      : { firstTry: correct, solved: correct }
    return { ...progress, quiz: { ...progress.quiz, [stepId]: next } }
  })
}

function revealQuiz(stationId: string, stepId: string) {
  updateStation(stationId, (progress) => {
    const record = progress.quiz[stepId]
    return {
      ...progress,
      quiz: { ...progress.quiz, [stepId]: { firstTry: record?.firstTry ?? false, solved: true } },
    }
  })
}

function completeStation(stationId: string) {
  if (stationProgress(stationId).completed) return
  updateStation(stationId, (progress) => ({ ...progress, completed: true }))
}

function reset() {
  commit(emptyData())
}

function quizRecord(stationId: string, stepId: string): QuizRecord | undefined {
  return state.value.stations[stationId]?.quiz[stepId]
}

function quizScore(stationId: string): { firstTry: number; total: number } {
  const station = getStation(stationId)
  if (!station) return { firstTry: 0, total: 0 }
  const quizzes = station.steps.filter((step) => step.kind === 'quiz')
  const records = stationProgress(stationId).quiz
  return {
    firstTry: quizzes.filter((step) => records[step.id]?.firstTry).length,
    total: quizzes.length,
  }
}

const stationStates = computed<Record<string, StationState>>(() => {
  const result: Record<string, StationState> = {}
  for (const station of stations) {
    const progress = state.value.stations[station.id]
    const total = station.steps.length
    const visitedCount = progress
      ? station.steps.filter((step) => progress.visited.includes(step.id)).length
      : 0
    const status: StationStatus = progress?.completed ? 'done' : visitedCount > 0 ? 'in-progress' : 'not-started'
    result[station.id] = { status, visitedCount: status === 'done' ? total : visitedCount, total }
  }
  return result
})

const percent = computed(() => {
  let total = 0
  let done = 0
  for (const entry of Object.values(stationStates.value)) {
    total += entry.total
    done += entry.visitedCount
  }
  return total === 0 ? 0 : Math.round((done / total) * 100)
})

const hasProgress = computed(() => Object.values(stationStates.value).some((entry) => entry.status !== 'not-started'))

const allDone = computed(() => Object.values(stationStates.value).every((entry) => entry.status === 'done'))

/** first unfinished station after the one the learner touched last, wrapping around */
const recommendedStationId = computed<string | null>(() => {
  const lastId = state.value.last?.stationId
  const lastIndex = stations.findIndex((station) => station.id === lastId)
  const lastState = lastId ? stationStates.value[lastId] : undefined
  const start = lastIndex === -1 ? 0 : lastState?.status === 'done' ? lastIndex + 1 : lastIndex
  for (let offset = 0; offset < stations.length; offset += 1) {
    const station = stations[(start + offset) % stations.length]
    if (station && stationStates.value[station.id]?.status !== 'done') return station.id
  }
  return null
})

const continueTarget = computed<ContinueTarget | null>(() => {
  const stationId = recommendedStationId.value
  const station = stationId ? getStation(stationId) : undefined
  if (!station) return null
  const last = state.value.last
  if (last?.stationId === station.id) {
    const index = station.steps.findIndex((step) => step.id === last.stepId)
    if (index !== -1) return { stationId: station.id, stepIndex: index }
  }
  const visited = stationProgress(station.id).visited
  const firstUnvisited = station.steps.findIndex((step) => !visited.includes(step.id))
  return { stationId: station.id, stepIndex: Math.max(firstUnvisited, 0) }
})

const lastPosition = computed(() => state.value.last)

export function useProgress() {
  return {
    percent,
    hasProgress,
    allDone,
    stationStates,
    recommendedStationId,
    continueTarget,
    lastPosition,
    visitStep,
    answerQuiz,
    revealQuiz,
    completeStation,
    reset,
    quizRecord,
    quizScore,
    stationProgress,
  }
}
