import { computed } from 'vue'
import { useTheme } from 'vuetify'

export type ThemeName = 'dark' | 'light'

const STORAGE_KEY = 'url-to-pixels:theme'

export function readThemePreference(): ThemeName {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

export function useThemePreference() {
  const theme = useTheme()
  const isDark = computed(() => theme.global.current.value.dark)

  function toggleTheme() {
    const next: ThemeName = isDark.value ? 'light' : 'dark'
    theme.change(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // storage unavailable (private mode) — theme still switches for this session
    }
  }

  return { isDark, toggleTheme }
}
