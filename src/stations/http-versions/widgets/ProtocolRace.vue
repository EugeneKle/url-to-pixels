<script setup lang="ts">
import { computed, onBeforeUnmount, shallowRef, watch } from 'vue'
import { mdiFlagCheckered, mdiFlash, mdiInformationOutline, mdiPlay } from '@mdi/js'
import NoteBlock from '@/components/NoteBlock.vue'
import { LOSS_VICTIM, simulateRace, type Protocol, type Segment, type SegmentKind } from '../raceModel'

const PROTOCOLS: { id: Protocol; title: string; transport: string }[] = [
  { id: 'h1', title: 'HTTP/1.1', transport: 'до 6 TCP-соединений' },
  { id: 'h2', title: 'HTTP/2', transport: '1 TCP-соединение' },
  { id: 'h3', title: 'HTTP/3', transport: '1 QUIC-соединение (UDP)' },
]

const LEGEND: { kind: SegmentKind; label: string }[] = [
  { kind: 'setup', label: 'рукопожатие' },
  { kind: 'queue', label: 'очередь' },
  { kind: 'wait', label: 'ждём ответ (1 RTT)' },
  { kind: 'download', label: 'загрузка' },
  { kind: 'stall', label: 'стоим из-за потери' },
]

const RACE_WALL_MS = 3600

const rtt = shallowRef(100)
const loss = shallowRef(false)
const now = shallowRef(Number.POSITIVE_INFINITY)
const running = shallowRef(false)

let frame: number | undefined

const results = computed(() => PROTOCOLS.map((item) => ({ ...item, result: simulateRace(item.id, { rtt: rtt.value, loss: loss.value }) })))
const scale = computed(() => Math.max(...results.value.map((item) => item.result.total)))
const finished = computed(() => now.value >= scale.value)
const winner = computed(() => results.value.reduce((best, item) => (item.result.total < best.result.total ? item : best)))

const summary = computed(() =>
  finished.value ? results.value.map((item) => `${item.title}: ${Math.round(item.result.total)} мс`).join(', ') : '',
)

const names = computed(() => results.value[0]?.result.rows.map((item) => item.name) ?? [])

function chipProps(id: Protocol, total: number) {
  const best = finished.value && id === winner.value.id
  return {
    variant: best ? ('flat' as const) : ('tonal' as const),
    color: best ? 'success' : undefined,
    prependIcon: now.value >= total ? mdiFlagCheckered : undefined,
  }
}

function chipText(total: number): string {
  return now.value >= total ? `${Math.round(total)} мс` : '…'
}

function percent(value: number): string {
  return `${(value / scale.value) * 100}%`
}

function segmentStyle(segment: Segment): Record<string, string> | null {
  if (now.value <= segment.start) return null
  return {
    left: percent(segment.start),
    width: percent(Math.min(segment.end, now.value) - segment.start),
  }
}

function stop() {
  if (frame !== undefined) cancelAnimationFrame(frame)
  frame = undefined
  running.value = false
}

function run() {
  stop()
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    now.value = Number.POSITIVE_INFINITY
    return
  }
  running.value = true
  now.value = 0
  const startedAt = performance.now()
  const tick = (time: number) => {
    const elapsed = ((time - startedAt) / RACE_WALL_MS) * scale.value
    if (elapsed >= scale.value) {
      now.value = Number.POSITIVE_INFINITY
      stop()
      return
    }
    now.value = elapsed
    frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
}

watch([rtt, loss], () => {
  stop()
  now.value = Number.POSITIVE_INFINITY
})

onBeforeUnmount(stop)
</script>

<template>
  <div class="race">
    <div class="race__controls">
      <div class="race__rtt">
        <span class="text-label-large">RTT: {{ rtt }} мс</span>
        <v-slider v-model="rtt" :min="20" :max="300" :step="10" color="primary" hide-details aria-label="RTT, миллисекунды" />
      </div>
      <div class="race__buttons">
        <v-btn color="primary" :prepend-icon="mdiPlay" @click="run">{{ running ? 'Заново' : 'Запустить гонку' }}</v-btn>
        <v-btn
          :variant="loss ? 'flat' : 'tonal'"
          :color="loss ? 'error' : undefined"
          :prepend-icon="mdiFlash"
          :aria-pressed="loss"
          @click="loss = !loss"
        >
          {{ loss ? 'Пакет потерян' : 'Потерять пакет' }}
        </v-btn>
      </div>
      <p class="race__hint text-body-small text-medium-emphasis">
        <template v-if="loss">Теряется один пакет из середины <code>{{ LOSS_VICTIM }}</code>. Смотри на красное.</template>
        <template v-else>Нажми «Потерять пакет», чтобы уронить кусочек <code>{{ LOSS_VICTIM }}</code>.</template>
      </p>
    </div>

    <div class="race__lanes" aria-hidden="true">
      <section v-for="lane in results" :key="lane.id" class="race__lane">
        <header class="race__lane-head">
          <div>
            <div class="text-title-small font-weight-bold">{{ lane.title }}</div>
            <div class="text-body-small text-medium-emphasis">{{ lane.transport }}</div>
          </div>
          <v-chip size="small" class="race__total" v-bind="chipProps(lane.id, lane.result.total)">
            {{ chipText(lane.result.total) }}
          </v-chip>
        </header>
        <div v-for="item in lane.result.rows" :key="item.name" class="race__row">
          <span class="race__name" :class="{ 'race__name--lost': item.lost }">{{ item.name }}</span>
          <span class="race__track">
            <template v-for="(segment, index) in item.segments" :key="index">
              <span
                v-if="segmentStyle(segment)"
                class="race__segment"
                :class="`race__segment--${segment.kind}`"
                :style="segmentStyle(segment) ?? undefined"
              />
            </template>
          </span>
        </div>
      </section>
    </div>

    <div class="race__board" aria-hidden="true">
      <span />
      <header v-for="lane in results" :key="lane.id" class="race__board-head">
        <div class="race__lane-head">
          <div class="text-title-small font-weight-bold">{{ lane.title }}</div>
          <v-chip size="small" class="race__total" v-bind="chipProps(lane.id, lane.result.total)">
            {{ chipText(lane.result.total) }}
          </v-chip>
        </div>
        <div class="text-body-small text-medium-emphasis">{{ lane.transport }}</div>
      </header>
      <template v-for="(name, rowIndex) in names" :key="name">
        <span class="race__name" :class="{ 'race__name--lost': loss && name === LOSS_VICTIM }">{{ name }}</span>
        <span v-for="lane in results" :key="lane.id" class="race__track">
          <template v-for="(segment, index) in lane.result.rows[rowIndex]?.segments ?? []" :key="index">
            <span
              v-if="segmentStyle(segment)"
              class="race__segment"
              :class="`race__segment--${segment.kind}`"
              :style="segmentStyle(segment) ?? undefined"
            />
          </template>
        </span>
      </template>
    </div>

    <p class="visually-hidden" aria-live="polite">{{ summary }}</p>

    <ul class="race__legend text-body-small">
      <li v-for="item in LEGEND" :key="item.kind">
        <span class="race__swatch" :class="`race__segment--${item.kind}`" />
        {{ item.label }}
      </li>
    </ul>

    <NoteBlock label="Это модель, а не замер" :icon="mdiInformationOutline" color="info">
      Каждый файл качается ~5 Мбит/с, борьбу за канал, медленный старт TCP и время работы сервера не считаем. Все
      файлы находятся сразу после HTML. Рукопожатие: TCP + TLS 1.3 = 2 RTT, QUIC = 1 RTT. Потеря стоит ровно 1 RTT на
      перепосылку. Реальные цифры другие, но кто кого ждёт — так.
    </NoteBlock>
  </div>
</template>

<style scoped>
.race {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.race__controls {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.race__rtt {
  display: grid;
  grid-template-columns: 104px minmax(0, 1fr);
  align-items: center;
  gap: 8px;
}

.race__buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.race__hint {
  margin: 0;
}

.race__hint code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.race__lanes {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.race__board {
  display: none;
  grid-template-columns: 88px repeat(3, minmax(0, 1fr));
  align-items: center;
  gap: 4px 12px;
  padding: 12px;
  border-radius: 12px;
  background: rgb(var(--v-theme-surface-light));
}

.race__board-head {
  align-self: end;
  margin-bottom: 6px;
}

@media (min-width: 840px) {
  .race__lanes {
    display: none;
  }

  .race__board {
    display: grid;
  }
}

.race__lane {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 12px;
  border-radius: 12px;
  background: rgb(var(--v-theme-surface-light));
}

.race__lane-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 5px;
}

.race__board .race__lane-head {
  align-items: center;
  margin-bottom: 2px;
}

.race__total {
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}

.race__row {
  display: grid;
  grid-template-columns: 86px minmax(0, 1fr);
  align-items: center;
  gap: 6px;
}

.race__name {
  overflow: hidden;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10.5px;
  line-height: 12px;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.race__name--lost {
  color: rgb(var(--v-theme-error));
  font-weight: 700;
}

.race__track {
  position: relative;
  height: 10px;
  border-radius: 3px;
  background: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 6%, transparent);
}

.race__segment {
  position: absolute;
  top: 0;
  bottom: 0;
}

.race__segment--setup {
  background: rgb(var(--v-theme-tertiary));
}

.race__segment--queue {
  background: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 28%, transparent);
}

.race__segment--wait {
  background: color-mix(in srgb, rgb(var(--v-theme-info)) 40%, transparent);
}

.race__segment--download {
  background: rgb(var(--v-theme-phase-http));
}

.race__segment--stall {
  background: repeating-linear-gradient(
    -45deg,
    rgb(var(--v-theme-error)) 0 3px,
    color-mix(in srgb, rgb(var(--v-theme-error)) 35%, transparent) 3px 6px
  );
}

.race__legend {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.race__legend li {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.race__swatch {
  display: inline-block;
  width: 14px;
  height: 10px;
  border-radius: 3px;
}
</style>
