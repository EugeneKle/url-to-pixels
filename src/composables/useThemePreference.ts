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

  function setAccent(accent: (typeof accents)[number]) {
    for (const mode of ['light', 'dark'] as const) {
      const colors = theme.themes.value[mode]?.colors
      if (colors) colors.primary = accent[mode]
    }
    try {
      localStorage.setItem(ACCENT_KEY, accent.light)
    } catch {
      // The selected accent still works for the current session.
    }
  }

  const primary = computed(() => theme.global.current.value.colors.primary)
  return { isDark, toggleTheme, primary, setAccent }
}

export const accents = [
  { label: 'Лаванда', dark: '#C4B6FF', light: '#5741B8' },
  { label: 'Мята', dark: '#81DECB', light: '#006B5D' },
  { label: 'Небо', dark: '#A3CBFF', light: '#205CB3' },
  { label: 'Роза', dark: '#FFB1CD', light: '#9B315F' },
]

const ACCENT_KEY = 'url-to-pixels:accent'

export function readAccent() {
  try {
    const saved = localStorage.getItem(ACCENT_KEY)
    return accents.find((accent) => accent.light === saved) ?? accents[0]!
  } catch {
    return accents[0]!
  }
}
