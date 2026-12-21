<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { mdiArrowRight, mdiCheckCircle, mdiChevronRight, mdiClockOutline, mdiPlay, mdiRestart } from '@mdi/js'
import CourseArt from '@/components/CourseArt.vue'
import { useProgress } from '@/composables/useProgress'
import { phases } from '@/phases'
import { getStation, stations } from '@/stations'
import type { Station } from '@/types'

const { continueTarget, hasProgress, allDone, stationStates, recommendedStationId } = useProgress()

const hoveredLesson = shallowRef<string>()

const continueStation = computed(() =>
  continueTarget.value ? getStation(continueTarget.value.stationId) : undefined,
)

const continueLink = computed(() => {
  const target = continueTarget.value
  if (!target) return { path: `/station/${stations[0]?.id ?? ''}`, query: { step: '1' } }
  return { path: `/station/${target.stationId}`, query: { step: String(target.stepIndex + 1) } }
})

const continueLabel = computed(() => {
  if (allDone.value) return 'Пройти ещё раз'
  return hasProgress.value ? 'Продолжить' : 'Начать'
})

const continueHint = computed(() => {
  const station = continueStation.value
  const target = continueTarget.value
  if (!station || !target) return 'Все уроки пройдены. Можно повторить любой.'
  if (!hasProgress.value) return `Урок 1. ${station.title} · ${station.minutes} мин`
  return `«${station.title}» · шаг ${target.stepIndex + 1} из ${station.steps.length}`
})

const doneCount = computed(() => stations.filter((station) => stationStates.value[station.id]?.status === 'done').length)

function statusText(station: Station): string {
  const state = stationStates.value[station.id]
  if (!state || state.status === 'not-started') return `${station.minutes} мин`
  if (state.status === 'done') return 'урок пройден'
  return `${state.visitedCount} из ${state.total} шагов`
}
</script>

<template>
  <div class="app-content course">
    <section class="hero">
      <div>
        <h1 class="hero__title">Как браузер<br />открывает сайт?</h1>
        <p class="hero__intro text-body-large">
          {{ stations.length }} коротких уроков о том, как браузер находит сайт, получает данные и рисует страницу.
        </p>
        <div class="hero__actions">
          <v-btn
            color="primary"
            size="x-large"
            variant="flat"
            :to="continueLink"
            :prepend-icon="allDone ? mdiRestart : mdiPlay"
          >
            {{ continueLabel }}
          </v-btn>
          <CourseArt class="hero__mini" />
        </div>
        <p class="hero__hint text-body-medium">{{ continueHint }}</p>
      </div>
      <CourseArt class="hero__art" />
    </section>

    <header class="course__heading">
      <h2 class="text-headline-small font-weight-bold">Уроки курса</h2>
      <span class="text-label-large text-medium-emphasis">Пройдено {{ doneCount }} из {{ stations.length }}</span>
    </header>
    <ol class="lessons">
      <li v-for="(station, index) in stations" :key="station.id">
        <v-card
          class="station-card"
          :class="{ 'station-card--recommended': station.id === recommendedStationId }"
          :to="`/station/${station.id}`"
          variant="flat"
          @mouseenter="hoveredLesson = station.id"
          @mouseleave="hoveredLesson = undefined"
          @focus="hoveredLesson = station.id"
          @blur="hoveredLesson = undefined"
        >
          <div class="station-card__row">
            <v-avatar :color="phases[station.phase].color" size="52" variant="tonal" rounded="xl">
              <v-icon :icon="station.icon" size="28" />
            </v-avatar>
            <div class="station-card__content">
              <div class="station-card__meta text-label-medium">
                <span>Урок {{ index + 1 }}</span>
                <span aria-hidden="true">·</span>
                <v-icon v-if="stationStates[station.id]?.status === 'done'" :icon="mdiCheckCircle" color="success" size="16" />
                <v-icon v-else-if="stationStates[station.id]?.status === 'not-started'" :icon="mdiClockOutline" size="14" />
                <span>{{ statusText(station) }}</span>
                <v-chip v-if="!station.ready" size="x-small">скоро</v-chip>
              </div>
              <h3 class="text-title-large font-weight-bold">{{ station.title }}</h3>
              <p class="station-card__hook text-body-medium">{{ station.hook }}</p>
              <div v-if="stationStates[station.id]?.status === 'in-progress'" class="station-card__progress">
                <v-progress-linear
                  :model-value="((stationStates[station.id]?.visitedCount ?? 0) / station.steps.length) * 100"
                  :color="phases[station.phase].color"
                  :shape="station.id === hoveredLesson ? 'wavy' : 'flat'"
                  height="4"
                  aria-hidden="true"
                />
              </div>
            </div>
            <v-icon
              :icon="station.id === recommendedStationId ? mdiArrowRight : mdiChevronRight"
              :color="station.id === recommendedStationId ? 'primary' : undefined"
              size="22"
            />
          </div>
        </v-card>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.course {
  max-width: 1032px;
  padding-top: clamp(16px, 3vw, 36px);
}

.course :is(h1, h2, h3, p) {
  margin: 0;
}

.hero {
  display: grid;
  grid-template-columns: 1.25fr 1fr;
  align-items: center;
  gap: 12px;
  padding: clamp(24px, 4vw, 44px);
  border-radius: 36px;
  background: color-mix(in srgb, rgb(var(--v-theme-primary)) 16%, rgb(var(--v-theme-surface)));
}

.hero__title {
  font-size: clamp(2rem, 4.6vw, 3.25rem);
  font-weight: 750;
  letter-spacing: -0.045em;
  line-height: 1.08;
  text-wrap: balance;
}

.hero .hero__intro {
  max-width: 43ch;
  margin: 16px 0 24px;
}

.hero .hero__hint {
  margin-top: 12px;
}

.hero__mini {
  display: none;
}

.hero__art {
  width: 100%;
  color: rgb(var(--v-theme-primary));
}

.course__heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin: 32px 4px 16px;
}

.lessons {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 380px), 1fr));
  gap: 12px;
  list-style: none;
  padding: 0;
  margin: 0;
}

.station-card {
  height: 100%;
  display: grid;
  align-items: center;
  border: 2px solid transparent;
}

.station-card--recommended {
  border-color: rgb(var(--v-theme-primary));
}

.station-card__row {
  display: flex;
  align-items: center;
  gap: clamp(10px, 1.6vw, 18px);
  padding: 20px;
}

.station-card__progress {
  display: flex;
  align-items: center;
  height: 10px;
  margin-top: 10px;
}

.station-card__content {
  flex: 1;
  min-width: 0;
}

.station-card__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  margin-bottom: 4px;
  color: rgba(var(--v-theme-on-surface), .76);
}

.station-card .station-card__hook {
  margin-top: 5px;
  color: rgba(var(--v-theme-on-surface), .8);
}

@media (max-width: 680px) {
  .hero {
    display: block;
    padding: 24px 20px;
    border-radius: 26px;
  }

  .hero__art {
    display: none;
  }

  .hero__actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .hero__mini {
    display: block;
    width: 104px;
    min-width: 0;
    color: rgb(var(--v-theme-primary));
  }

  .hero__title {
    font-size: clamp(1.7rem, 8.5vw, 2.4rem);
  }

  .station-card__row {
    align-items: flex-start;
    padding: 16px 12px;
  }

  .station-card__row > :last-child {
    align-self: center;
  }
}
</style>
