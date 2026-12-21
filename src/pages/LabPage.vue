<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { experiments } from '@/lab/experiments'
import '@/lab/lab.css'

const route = useRoute()
const router = useRouter()

const openId = computed<string | undefined>({
  get() {
    const value = route.query.open
    return typeof value === 'string' && experiments.some((experiment) => experiment.id === value) ? value : undefined
  },
  set(value) {
    router.replace({ query: { ...route.query, open: value || undefined } })
  },
})

let scrollTimer: ReturnType<typeof setTimeout> | undefined

// the previously open panel collapses above and can push the new one out of view
function revealOpen(delay: number) {
  clearTimeout(scrollTimer)
  scrollTimer = setTimeout(async () => {
    await nextTick()
    const id = openId.value
    const element = id ? document.getElementById(`experiment-${id}`) : null
    if (!element) return
    const top = element.getBoundingClientRect().top
    if (top >= 64 && top <= window.innerHeight * 0.6) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    element.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' })
  }, delay)
}

function onUpdate(value: unknown) {
  openId.value = typeof value === 'string' ? value : undefined
  if (typeof value === 'string') revealOpen(320)
}

onMounted(() => {
  if (openId.value) revealOpen(0)
})

onBeforeUnmount(() => clearTimeout(scrollTimer))
</script>

<template>
  <div class="app-content lab-page">
    <h1 class="text-headline-medium font-weight-bold">Лаборатория</h1>
    <p class="lab-page__intro text-body-large text-medium-emphasis">
      В уроках — модели. Здесь — настоящее: твой браузер, эта страница и живая сеть. Открывай по одному.
    </p>

    <v-expansion-panels :model-value="openId" class="lab-page__panels" @update:model-value="onUpdate">
      <v-expansion-panel
        v-for="experiment in experiments"
        :id="`experiment-${experiment.id}`"
        :key="experiment.id"
        :value="experiment.id"
        class="lab-page__panel"
        rounded="xl"
      >
        <v-expansion-panel-title class="lab-page__title">
          <div class="lab-page__head">
            <v-avatar :color="experiment.color" variant="tonal" size="40" rounded="lg">
              <v-icon :icon="experiment.icon" />
            </v-avatar>
            <div class="lab-page__text">
              <div class="text-title-medium font-weight-bold">{{ experiment.title }}</div>
              <div class="text-body-medium text-medium-emphasis">{{ experiment.teaser }}</div>
              <div class="lab-page__tool text-label-medium">{{ experiment.tool }}</div>
            </div>
          </div>
        </v-expansion-panel-title>
        <v-expansion-panel-text>
          <component :is="experiment.component" />
        </v-expansion-panel-text>
      </v-expansion-panel>
    </v-expansion-panels>
  </div>
</template>

<style scoped>
.lab-page__intro {
  margin: 8px 0 20px;
}

.lab-page__panels {
  gap: 10px;
}

.lab-page__panel {
  scroll-margin-top: 72px;
}

.lab-page__panel::after {
  display: none;
}

.lab-page__head {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  min-width: 0;
}

.lab-page__text {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.lab-page__tool {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  color: rgb(var(--v-theme-secondary));
}

@media (max-width: 599px) {
  .lab-page__title {
    padding-inline: 14px;
  }

  .lab-page__panel :deep(.v-expansion-panel-text__wrapper) {
    padding-inline: 14px;
  }
}
</style>
