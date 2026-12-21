import 'vuetify/styles'
import { createVuetify } from 'vuetify'
import { aliases, mdi } from 'vuetify/iconsets/mdi-svg'
import { readThemePreference } from '@/composables/useThemePreference'

const phaseColorsDark = {
  'phase-browser': '#7AA7FF',
  'phase-naming': '#B39DFF',
  'phase-network': '#5FD3E6',
  'phase-transport': '#7AD192',
  'phase-security': '#F2D25C',
  'phase-http': '#FFAB5E',
  'phase-render': '#E58FE8',
  'phase-finale': '#FF8F8F',
}

const phaseColorsLight = {
  'phase-browser': '#2F5FD0',
  'phase-naming': '#6B4FD8',
  'phase-network': '#00838F',
  'phase-transport': '#2E7D32',
  'phase-security': '#8A6100',
  'phase-http': '#B84F00',
  'phase-render': '#A23AA2',
  'phase-finale': '#C62848',
}

// pastel dark-theme colors need dark text; Vuetify's automatic pick goes white
function onColors(names: string[], value: string): Record<string, string> {
  return Object.fromEntries(names.map((name) => [`on-${name}`, value]))
}

export const vuetify = createVuetify({
  theme: {
    defaultTheme: readThemePreference(),
    themes: {
      dark: {
        dark: true,
        colors: {
          background: '#11141A',
          surface: '#1A1F27',
          'surface-bright': '#262C36',
          'surface-light': '#262C36',
          'surface-variant': '#C4CAD4',
          'on-surface-variant': '#11141A',
          primary: '#7AA7FF',
          secondary: '#7FD1C1',
          tertiary: '#C3A6FF',
          success: '#6FD08C',
          error: '#FF8A80',
          warning: '#FFC069',
          info: '#6CC4FF',
          ...phaseColorsDark,
          ...onColors(['primary', 'secondary', 'tertiary', 'success', 'error', 'warning', 'info', ...Object.keys(phaseColorsDark)], '#10131A'),
        },
      },
      light: {
        dark: false,
        colors: {
          background: '#F5F7FB',
          surface: '#FFFFFF',
          'surface-bright': '#FFFFFF',
          'surface-light': '#EEF1F6',
          'surface-variant': '#424A57',
          'on-surface-variant': '#EEF1F6',
          primary: '#2F5FD0',
          secondary: '#00796B',
          tertiary: '#6B4FD8',
          success: '#2E7D32',
          error: '#C62828',
          warning: '#9A5B00',
          info: '#0277BD',
          ...phaseColorsLight,
        },
      },
    },
  },
  icons: {
    defaultSet: 'mdi',
    aliases,
    sets: { mdi },
  },
  defaults: {
    VCard: { rounded: 'xl' },
    VBtn: { rounded: 'lg' },
    VChip: { rounded: 'lg' },
  },
})
