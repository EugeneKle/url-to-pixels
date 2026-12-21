<script setup lang="ts">
import { computed } from 'vue'
import { mdiArrowRight, mdiCheckCircle, mdiChevronRight, mdiPlay, mdiRestart } from '@mdi/js'
import { useProgress } from '@/composables/useProgress'
import { phases } from '@/phases'
import { getStation, stations } from '@/stations'
import type { PhaseId, Station } from '@/types'

const { continueTarget, hasProgress, allDone, stationStates, recommendedStationId } = useProgress()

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

interface PhaseGroup {
  phase: PhaseId
  stations: { station: Station; number: number }[]
}

const groups = computed<PhaseGroup[]>(() => {
  const result: PhaseGroup[] = []
  stations.forEach((station, index) => {
    const previous = result[result.length - 1]
    const item = { station, number: index + 1 }
    if (previous?.phase === station.phase) previous.stations.push(item)
    else result.push({ phase: station.phase, stations: [item] })
  })
  return result
})

function statusText(station: Station): string {
  const state = stationStates.value[station.id]
  if (!state || state.status === 'not-started') return `${station.minutes} мин`
  if (state.status === 'done') return 'урок пройден'
  return `${state.visitedCount} из ${state.total} шагов`
}
</script>

<template>
  <div class="app-content">
    <section class="hero">
      <h1 class="text-headline-medium hero__title">Что происходит, когда ты вводишь адрес сайта?</h1>
      <p class="text-body-large text-medium-emphasis">
        За {{ stations.length }} коротких уроков ты узнаешь, как браузер находит сайт, получает данные и рисует страницу.
      </p>
      <v-btn
        class="hero__button"
        color="primary"
        size="x-large"
        variant="flat"
        :to="continueLink"
        :prepend-icon="allDone ? mdiRestart : mdiPlay"
        :append-icon="mdiArrowRight"
      >
        {{ continueLabel }}
      </v-btn>
      <p class="text-body-medium text-medium-emphasis mt-2">{{ continueHint }}</p>
      <p class="text-label-large mt-1">Пройдено {{ doneCount }} из {{ stations.length }} уроков</p>
    </section>

    <h2 class="visually-hidden">Уроки курса</h2>
    <section
      v-for="group in groups"
      :key="group.phase"
      class="phase-group"
      :style="{ '--phase-color': `var(--v-theme-${phases[group.phase].color})` }"
    >
      <h3 class="phase-group__title text-label-large">{{ phases[group.phase].title }}</h3>
      <ol class="phase-group__list">
        <li
          v-for="{ station, number } in group.stations"
          :key="station.id"
          class="phase-group__item"
          :class="`phase-group__item--${stationStates[station.id]?.status ?? 'not-started'}`"
          :value="number"
        >
          <v-card
            class="station-card"
            :class="{ 'station-card--recommended': station.id === recommendedStationId }"
            :to="`/station/${station.id}`"
            :variant="station.id === recommendedStationId ? 'outlined' : 'flat'"
            :color="station.id === recommendedStationId ? 'primary' : undefined"
          >
            <div class="station-card__body">
              <v-avatar class="station-card__icon" :color="phases[station.phase].color" variant="tonal" size="44">
                <v-icon :icon="station.icon" />
              </v-avatar>
              <div class="station-card__text">
                <div class="station-card__title text-title-medium">
                  <span class="text-medium-emphasis">{{ number }}.</span> {{ station.title }}
                </div>
                <div class="text-body-medium text-medium-emphasis">{{ station.hook }}</div>
                <div class="station-card__meta">
                  <span class="text-label-medium" :class="{ 'text-success': stationStates[station.id]?.status === 'done' }">
                    <v-icon v-if="stationStates[station.id]?.status === 'done'" :icon="mdiCheckCircle" size="16" />
                    {{ statusText(station) }}
                  </span>
                  <v-chip v-if="station.id === recommendedStationId" size="x-small" color="primary" variant="flat">
                    {{ hasProgress ? 'дальше' : 'начать здесь' }}
                  </v-chip>
                  <v-chip v-if="!station.ready" size="x-small" variant="tonal">скоро</v-chip>
                </div>
                <v-progress-linear
                  v-if="stationStates[station.id]?.status === 'in-progress'"
                  class="mt-2"
                  :model-value="((stationStates[station.id]?.visitedCount ?? 0) / (stationStates[station.id]?.total || 1)) * 100"
                  :color="phases[station.phase].color"
                  bg-color="surface-light"
                  rounded
                  height="4"
                  aria-hidden="true"
                />
              </div>
              <v-icon class="station-card__chevron" :icon="mdiChevronRight" />
            </div>
          </v-card>
        </li>
      </ol>
    </section>
  </div>
</template>

<style scoped>
.hero {
  padding: 8px 0 24px;
}

.hero__title {
  margin: 0 0 8px;
  font-weight: 700;
}

.hero p {
  margin: 0;
}

.hero__button {
  margin-top: 20px;
}

@media (max-width: 599px) {
  .hero__button {
    width: 100%;
  }
}

.phase-group {
  margin-top: 8px;
}

.phase-group__title {
  margin: 16px 0 8px;
  padding-left: 28px;
  color: rgb(var(--phase-color));
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.phase-group__list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.phase-group__item {
  position: relative;
  padding: 0 0 12px 28px;
}

.phase-group__item::before {
  content: '';
  position: absolute;
  left: 8px;
  top: 0;
  bottom: 0;
  width: 3px;
  border-radius: 2px;
  background: rgb(var(--phase-color));
  opacity: 0.35;
}

.phase-group__item::after {
  content: '';
  position: absolute;
  left: 2px;
  top: 30px;
  width: 15px;
  height: 15px;
  border-radius: 50%;
  border: 3px solid rgb(var(--phase-color));
  background: rgb(var(--v-theme-background));
}

.phase-group__item--in-progress::after {
  background: linear-gradient(90deg, rgb(var(--phase-color)) 50%, rgb(var(--v-theme-background)) 50%);
}

.phase-group__item--done::after {
  background: rgb(var(--phase-color));
}

.station-card {
  background: rgb(var(--v-theme-surface));
}

.station-card--recommended {
  border-width: 2px;
}

.station-card__body {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 8px 14px 14px;
}

.station-card__text {
  flex: 1;
  min-width: 0;
  color: rgb(var(--v-theme-on-surface));
}

.station-card__title {
  font-weight: 600;
}

.station-card__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
  margin-top: 6px;
}

.station-card__chevron {
  align-self: center;
  opacity: 0.5;
}
</style>
