import { onBeforeUnmount, onMounted, shallowRef } from 'vue'

export function useNavigationEntry() {
  const supported = typeof performance !== 'undefined' && typeof performance.getEntriesByType === 'function'
  const entry = shallowRef<PerformanceNavigationTiming | null>(null)
  const complete = shallowRef(false)
  /** the page has loaded and the browser still reports no navigation entry */
  const missing = shallowRef(false)
  let timer: ReturnType<typeof setTimeout> | undefined

  function read() {
    if (!supported) return
    const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
    entry.value = navigation ?? null
    complete.value = Boolean(navigation && navigation.loadEventEnd > 0)
    missing.value = !navigation && document.readyState === 'complete'
  }

  // loadEventEnd is written only after every load handler has returned
  function onLoad() {
    timer = setTimeout(read, 0)
  }

  onMounted(() => {
    read()
    if (!complete.value) window.addEventListener('load', onLoad, { once: true })
  })

  onBeforeUnmount(() => {
    window.removeEventListener('load', onLoad)
    clearTimeout(timer)
  })

  return { supported, entry, complete, missing, read }
}
