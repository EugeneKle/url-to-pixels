<script setup lang="ts">
import { computed, onMounted, shallowRef } from 'vue'
import { mdiRefresh } from '@mdi/js'
import { getStation } from '@/stations'
import { summarizeNavigation, type NavigationSummary, type TimingRow } from './navigationTiming'

const summary = shallowRef<NavigationSummary | null>(null)
const unsupported = shallowRef(false)

function read() {
  const entry = typeof performance !== 'undefined' ? performance.getEntriesByType?.('navigation')[0] : undefined
  if (!entry || !('domInteractive' in entry)) {
    unsupported.value = true
    return
  }
  summary.value = summarizeNavigation(entry as PerformanceNavigationTiming, location)
}

onMounted(read)

const spans = computed(() => summary.value?.rows.filter((row) => !row.milestone) ?? [])
const milestones = computed(() => summary.value?.rows.filter((row) => row.milestone) ?? [])

function ms(value: number): string {
  return value < 10 && value > 0 ? `${value.toFixed(1).replace('.', ',')} мс` : `${Math.round(value)} мс`
}

function percent(value: number): string {
  const end = summary.value?.end ?? 1
  return `${Math.min(Math.max(value / end, 0), 1) * 100}%`
}

function barStyle(row: TimingRow) {
  return { left: percent(row.start), width: percent(row.duration) }
}

function stationTitle(id: string): string {
  return getStation(id)?.title ?? id
}
</script>

<template>
  <div class="real-timing">
    <p v-if="unsupported" class="text-body-medium">
      Этот браузер не отдаёт Navigation Timing. Открой приложение в свежем Chrome, Firefox или Safari.
    </p>

    <template v-else-if="summary">
      <div class="real-timing__chips">
        <v-chip size="small" variant="tonal" color="phase-http">Протокол: {{ summary.protocol }}</v-chip>
        <v-chip v-if="summary.fromCache" size="small" variant="tonal" color="success">HTML из кэша</v-chip>
        <v-btn class="real-timing__refresh" size="small" variant="text" :prepend-icon="mdiRefresh" @click="read">
          Обновить
        </v-btn>
      </div>

      <ul class="real-timing__rows">
        <li v-for="row in spans" :key="row.id" class="real-timing__row">
          <div class="real-timing__head">
            <span class="text-label-large">{{ row.label }}</span>
            <span class="real-timing__value text-label-large">{{ ms(row.duration) }}</span>
          </div>
          <div class="real-timing__track" aria-hidden="true">
            <span v-if="row.duration > 0" class="real-timing__bar" :style="barStyle(row)" />
          </div>
          <div class="real-timing__meta text-body-small text-medium-emphasis">
            <span v-if="row.note">{{ row.note }}. </span>
            <router-link class="real-timing__link" :to="`/station/${row.station}`">{{ stationTitle(row.station) }}</router-link>
          </div>
        </li>
      </ul>

      <ul class="real-timing__milestones">
        <li v-for="row in milestones" :key="row.id" class="real-timing__milestone">
          <span class="real-timing__dot" aria-hidden="true" />
          <code>{{ row.label }}</code>
          <span class="real-timing__value text-label-large">
            {{ row.start > 0 ? `на ${ms(row.start)}` : '—' }}
          </span>
          <span v-if="row.note" class="text-body-small text-medium-emphasis">{{ row.note }}</span>
        </li>
      </ul>

      <p v-if="summary.protocol === 'не сообщается'" class="real-timing__fine text-body-small text-medium-emphasis">
        Протокол браузер иногда не сообщает: например, когда ответ пришёл из кэша или от Service Worker.
      </p>
      <p class="real-timing__fine text-body-small text-medium-emphasis">
        Это замер первой загрузки приложения, а не этого шага: дальше страница не перезагружается, станции
        переключает JavaScript. Время отсчитывается от начала навигации.
      </p>
    </template>
  </div>
</template>

<style scoped>
.real-timing {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.real-timing p {
  margin: 0;
}

.real-timing__chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.real-timing__refresh {
  margin-left: auto;
}

.real-timing__rows,
.real-timing__milestones {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}

.real-timing__rows {
  gap: 10px;
}

.real-timing__head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.real-timing__value {
  font-variant-numeric: tabular-nums;
  font-weight: 700;
}

.real-timing__track {
  position: relative;
  height: 10px;
  margin: 4px 0 2px;
  border-radius: 5px;
  background: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 8%, transparent);
}

.real-timing__bar {
  position: absolute;
  top: 0;
  bottom: 0;
  min-width: 3px;
  border-radius: 5px;
  background: rgb(var(--v-theme-phase-finale));
}

.real-timing__link {
  color: rgb(var(--v-theme-primary));
}

.real-timing__milestones {
  gap: 6px;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgb(var(--v-theme-surface-light));
}

.real-timing__milestone {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
}

.real-timing__milestone code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 13px;
}

.real-timing__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgb(var(--v-theme-phase-render));
}
</style>
