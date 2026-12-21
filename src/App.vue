<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useDisplay } from 'vuetify'
import {
  mdiBookAlphabet,
  mdiFlaskOutline,
  mdiBookOpenPageVariantOutline,
  mdiNoteTextOutline,
  mdiWeatherNight,
  mdiWeatherSunny,
} from '@mdi/js'
import SettingsMenu from '@/components/SettingsMenu.vue'
import { useProgress } from '@/composables/useProgress'
import { useThemePreference } from '@/composables/useThemePreference'

const sections = [
  { to: '/', title: 'Уроки', icon: mdiBookOpenPageVariantOutline },
  { to: '/lab', title: 'Лаборатория', icon: mdiFlaskOutline },
  { to: '/cheatsheet', title: 'Шпаргалка', icon: mdiNoteTextOutline },
  { to: '/glossary', title: 'Словарь', icon: mdiBookAlphabet },
]

const route = useRoute()
const { mdAndUp, width } = useDisplay()
const { percent } = useProgress()
const { isDark, toggleTheme } = useThemePreference()

const inStation = computed(() => route.name === 'station')
const activeSection = computed(() => (inStation.value ? '/' : route.path))
const showBottomNav = computed(() => !mdAndUp.value && !inStation.value)
</script>

<template>
  <v-app>
    <v-app-bar flat border="b" density="comfortable">
      <router-link to="/" class="app-title text-title-large ml-4">От URL до пикселей</router-link>

      <v-tabs
        v-if="mdAndUp"
        class="ml-6"
        :model-value="activeSection"
        color="primary"
        density="comfortable"
        aria-label="Разделы"
      >
        <v-tab v-for="section in sections" :key="section.to" :value="section.to" :to="section.to" :prepend-icon="width >= 980 ? section.icon : undefined">
          {{ section.title }}
        </v-tab>
      </v-tabs>

      <v-spacer />

      <v-progress-circular
        class="mr-2"
        :model-value="percent"
        color="primary"
        bg-color="surface-light"
        size="40"
        width="4"
        :aria-label="`Пройдено ${percent}% курса`"
        :title="`Пройдено ${percent}% курса`"
      >
        <span class="app-progress-text">{{ percent }}%</span>
      </v-progress-circular>

      <v-btn
        :icon="isDark ? mdiWeatherSunny : mdiWeatherNight"
        :aria-label="isDark ? 'Включить светлую тему' : 'Включить тёмную тему'"
        :title="isDark ? 'Светлая тема' : 'Тёмная тема'"
        @click="toggleTheme"
      />
      <SettingsMenu />
    </v-app-bar>

    <v-main>
      <router-view />
    </v-main>

    <v-bottom-navigation v-if="showBottomNav" tag="nav" :model-value="activeSection" color="primary" grow border="t" aria-label="Разделы">
      <v-btn v-for="section in sections" :key="section.to" :value="section.to" :to="section.to">
        <v-icon :icon="section.icon" />
        <span>{{ section.title }}</span>
      </v-btn>
    </v-bottom-navigation>
  </v-app>
</template>

<style scoped>
.app-title {
  min-width: 0;
  overflow: hidden;
  color: inherit;
  text-decoration: none;
  font-weight: 700;
  letter-spacing: -0.035em;
  white-space: nowrap;
  text-overflow: ellipsis;
}

@media (max-width: 420px), (min-width: 840px) and (max-width: 979px) {
  .app-title {
    font-size: 1.0625rem;
  }
}

.app-progress-text {
  font-size: 11px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
</style>
