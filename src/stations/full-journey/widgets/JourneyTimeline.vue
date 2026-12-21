<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { mdiArrowRight } from '@mdi/js'
import RichText from '@/components/RichText.vue'
import { getStation } from '@/stations'
import { buildJourney, type JourneyRow, type Protocol } from './journeyModel'

const rttOptions = [
  { value: 20, label: 'рядом · 20 мс' },
  { value: 80, label: 'соседняя страна · 80 мс' },
  { value: 250, label: 'за океаном · 250 мс' },
]

const protocolOptions: { value: Protocol; label: string }[] = [
  { value: 'h1', label: 'HTTP/1.1' },
  { value: 'h2', label: 'HTTP/2' },
  { value: 'h3', label: 'HTTP/3' },
]

const rowColors: Record<string, string> = {
  url: 'phase-browser',
  dns: 'phase-naming',
  connect: 'phase-transport',
  tls: 'phase-security',
  request: 'phase-http',
  server: 'phase-http',
  response: 'phase-http',
  parse: 'phase-render',
  subresources: 'phase-http',
  render: 'phase-render',
  image: 'phase-render',
}

const rtt = shallowRef(80)
const protocol = shallowRef<Protocol>('h2')
const dnsCached = shallowRef(false)
const connectionReused = shallowRef(false)
const resourcesCached = shallowRef(false)
const selectedId = shallowRef<string | null>(null)

const journey = computed(() =>
  buildJourney({
    rtt: rtt.value,
    protocol: protocol.value,
    dnsCached: dnsCached.value,
    connectionReused: connectionReused.value,
    resourcesCached: resourcesCached.value,
  }),
)

// Scale is the coldest case for the chosen RTT, so warming up visibly shrinks the bars.
const scale = computed(
  () =>
    buildJourney({
      rtt: rtt.value,
      protocol: 'h1',
      dnsCached: false,
      connectionReused: false,
      resourcesCached: false,
    }).total,
)

function stationTitle(id: string): string {
  return getStation(id)?.title ?? id
}

function ms(value: number): string {
  return `${Math.round(value)} мс`
}

function barStyle(row: JourneyRow) {
  return {
    left: `${(row.start / scale.value) * 100}%`,
    width: `${((row.end - row.start) / scale.value) * 100}%`,
    background: `rgb(var(--v-theme-${rowColors[row.id] ?? 'primary'}))`,
  }
}

function toggleRow(id: string) {
  selectedId.value = selectedId.value === id ? null : id
}
</script>

<template>
  <div class="journey">
    <div class="journey__controls">
      <div class="journey__group" role="group" aria-label="Где сервер">
        <span class="journey__group-label text-label-medium text-medium-emphasis">Сервер</span>
        <v-btn
          v-for="option in rttOptions"
          :key="option.value"
          size="small"
          :variant="rtt === option.value ? 'flat' : 'outlined'"
          :color="rtt === option.value ? 'phase-finale' : undefined"
          :aria-pressed="rtt === option.value"
          @click="rtt = option.value"
        >
          {{ option.label }}
        </v-btn>
      </div>
      <div class="journey__group" role="group" aria-label="Протокол">
        <span class="journey__group-label text-label-medium text-medium-emphasis">Протокол</span>
        <v-btn
          v-for="option in protocolOptions"
          :key="option.value"
          size="small"
          :variant="protocol === option.value ? 'flat' : 'outlined'"
          :color="protocol === option.value ? 'phase-finale' : undefined"
          :aria-pressed="protocol === option.value"
          @click="protocol = option.value"
        >
          {{ option.label }}
        </v-btn>
      </div>
      <div class="journey__group" role="group" aria-label="Что уже есть у браузера">
        <span class="journey__group-label text-label-medium text-medium-emphasis">Уже есть</span>
        <v-btn
          size="small"
          :variant="dnsCached || connectionReused ? 'flat' : 'outlined'"
          :color="dnsCached || connectionReused ? 'phase-finale' : undefined"
          :aria-pressed="dnsCached || connectionReused"
          :disabled="connectionReused"
          @click="dnsCached = !dnsCached"
        >
          адрес в DNS-кэше
        </v-btn>
        <v-btn
          size="small"
          :variant="connectionReused ? 'flat' : 'outlined'"
          :color="connectionReused ? 'phase-finale' : undefined"
          :aria-pressed="connectionReused"
          @click="connectionReused = !connectionReused"
        >
          открытое соединение
        </v-btn>
        <v-btn
          size="small"
          :variant="resourcesCached ? 'flat' : 'outlined'"
          :color="resourcesCached ? 'phase-finale' : undefined"
          :aria-pressed="resourcesCached"
          @click="resourcesCached = !resourcesCached"
        >
          CSS, JS, картинка в кэше
        </v-btn>
      </div>
    </div>

    <dl class="journey__totals" aria-live="polite">
      <div class="journey__total">
        <dt class="text-label-medium text-medium-emphasis">TTFB</dt>
        <dd class="text-title-large">{{ ms(journey.ttfb) }}</dd>
      </div>
      <div class="journey__total">
        <dt class="text-label-medium text-medium-emphasis">FCP</dt>
        <dd class="text-title-large">{{ ms(journey.fcp) }}</dd>
      </div>
      <div class="journey__total journey__total--main">
        <dt class="text-label-medium text-medium-emphasis">LCP · итого</dt>
        <dd class="text-title-large">{{ ms(journey.lcp) }}</dd>
      </div>
    </dl>

    <ul class="journey__rows">
      <li v-for="row in journey.rows" :key="row.id">
        <button
          type="button"
          class="journey__row"
          :class="{ 'journey__row--selected': selectedId === row.id }"
          :aria-expanded="selectedId === row.id"
          @click="toggleRow(row.id)"
        >
          <span class="journey__label">
            <span class="text-label-large">{{ row.label }}</span>
            <span class="journey__duration text-label-small text-medium-emphasis">
              {{ row.end > row.start ? ms(row.end - row.start) : row.skipped?.label ?? '0 мс' }}
            </span>
          </span>
          <span class="journey__track" aria-hidden="true">
            <span v-if="row.end > row.start" class="journey__bar" :style="barStyle(row)" />
            <span v-else class="journey__tick" :style="{ left: `${(row.start / scale) * 100}%` }" />
          </span>
        </button>
        <div v-if="selectedId === row.id" class="journey__detail text-body-medium">
          <RichText v-if="row.skipped && row.end === row.start" :text="`Сейчас 0 мс: ${row.skipped.why}.`" />
          <RichText :text="row.hint" />
          <v-btn
            class="journey__link"
            variant="tonal"
            size="small"
            color="phase-finale"
            :append-icon="mdiArrowRight"
            :to="`/station/${row.station}`"
          >
            Вспомнить: {{ stationTitle(row.station) }}
          </v-btn>
        </div>
      </li>
    </ul>
    <div class="journey__axis text-label-small text-medium-emphasis" aria-hidden="true">
      <span>0</span>
      <span>{{ ms(scale) }}</span>
    </div>


    <p class="journey__fine text-body-small text-medium-emphasis">
      Модель: сервер отвечает за 100 мс, HTML 40 КБ, картинка 120 КБ, ширина канала не ограничивает. Для HTTP/3 считаем,
      что браузер уже знает о нём (через Alt-Svc или DNS).
    </p>
  </div>
</template>

<style scoped>
.journey {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.journey__controls {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.journey__group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.journey__group-label {
  min-width: 72px;
}

.journey__totals {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin: 0;
}

.journey__total {
  padding: 8px 10px;
  border-radius: 12px;
  background: rgb(var(--v-theme-surface-light));
}

.journey__total dd {
  margin: 0;
  font-variant-numeric: tabular-nums;
  font-weight: 700;
}

.journey__total--main {
  background: color-mix(in srgb, rgb(var(--v-theme-phase-finale)) 18%, transparent);
}

.journey__rows {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.journey__row {
  display: grid;
  grid-template-columns: 128px minmax(0, 1fr);
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 4px 6px;
  border: 0;
  border-radius: 8px;
  color: inherit;
  font: inherit;
  background: transparent;
  text-align: start;
  cursor: pointer;
}

.journey__row:hover {
  background: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 6%, transparent);
}

.journey__row--selected {
  background: color-mix(in srgb, rgb(var(--v-theme-phase-finale)) 16%, transparent);
}

.journey__label {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.2;
}

.journey__duration {
  font-variant-numeric: tabular-nums;
}

.journey__track {
  position: relative;
  height: 18px;
  border-radius: 4px;
  background: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 6%, transparent);
}

.journey__bar {
  position: absolute;
  top: 0;
  bottom: 0;
  min-width: 2px;
  border-radius: 4px;
  transition:
    left 300ms ease,
    width 300ms ease;
}

.journey__tick {
  position: absolute;
  top: -2px;
  bottom: -2px;
  width: 2px;
  margin-left: -1px;
  background: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 40%, transparent);
}

.journey__axis {
  display: flex;
  justify-content: space-between;
  margin-top: -8px;
  padding-left: 142px;
  padding-right: 6px;
}

.journey__detail {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  margin: 4px 0 8px;
  padding: 10px 12px;
  border-radius: 12px;
  background: color-mix(in srgb, rgb(var(--v-theme-phase-finale)) 10%, transparent);
}

.journey__detail p {
  margin: 0;
}

.journey__link {
  max-width: 100%;
}

.journey__fine {
  margin: 0;
}

@media (max-width: 599px) {
  .journey__row {
    grid-template-columns: 104px minmax(0, 1fr);
  }

  .journey__axis {
    padding-left: 118px;
  }

  .journey__group-label {
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .journey__bar {
    transition: none;
  }
}
</style>
