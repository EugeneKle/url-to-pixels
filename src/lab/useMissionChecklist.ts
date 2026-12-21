import { computed, shallowRef } from 'vue'

const STORAGE_KEY = 'url-to-pixels:lab-missions:v1'

function load(): ReadonlySet<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return new Set()
    const value: unknown = JSON.parse(raw)
    if (Array.isArray(value)) return new Set(value.filter((id): id is string => typeof id === 'string'))
  } catch {
    // corrupted JSON or storage unavailable — start clean
  }
  return new Set()
}

const done = shallowRef<ReadonlySet<string>>(load())

window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY || event.key === null) done.value = load()
})

function commit(next: ReadonlySet<string>) {
  done.value = next
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]))
  } catch {
    // storage full or unavailable — ticks live for this session only
  }
}

function toggle(id: string) {
  const next = new Set(done.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  commit(next)
}

function reset() {
  commit(new Set())
}

export function useMissionChecklist(ids: readonly string[]) {
  const doneCount = computed(() => ids.filter((id) => done.value.has(id)).length)
  return { done, doneCount, toggle, reset }
}
