<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { mdiPlay } from '@mdi/js'

type BlockKind = 'tcp' | 'tls' | 'quic' | 'request'

interface Setup {
  id: string
  title: string
  blocks: BlockKind[]
}

const SETUPS: Setup[] = [
  { id: 'tls12', title: 'TCP + TLS 1.2', blocks: ['tcp', 'tls', 'tls', 'request'] },
  { id: 'tls13', title: 'TCP + TLS 1.3', blocks: ['tcp', 'tls', 'request'] },
  { id: 'quic', title: 'QUIC (HTTP/3)', blocks: ['quic', 'request'] },
  { id: 'zero', title: 'QUIC 0-RTT, повторный заход', blocks: ['request'] },
]

const BLOCK_LABELS: Record<BlockKind, string> = {
  tcp: 'TCP',
  tls: 'TLS',
  quic: 'QUIC + TLS',
  request: 'GET → 200',
}

const PRESETS = [
  { label: 'Тот же город', rtt: 10 },
  { label: 'Европа ↔ США', rtt: 100 },
  { label: 'Плохая мобильная сеть', rtt: 300 },
]

const MAX_BLOCKS = Math.max(...SETUPS.map((item) => item.blocks.length))
const BLOCK_MS = 550

const rtt = shallowRef(100)
const runId = shallowRef(0)

/** round trips before the request can leave, and until the first byte of the response */
function roundTrips(setup: Setup): { beforeRequest: number; toFirstByte: number } {
  return { beforeRequest: setup.blocks.length - 1, toFirstByte: setup.blocks.length }
}

const rows = computed(() =>
  SETUPS.map((setup) => {
    const trips = roundTrips(setup)
    return { ...setup, ...trips, ms: trips.toFirstByte * rtt.value }
  }),
)

const saving = computed(() => {
  const first = rows.value[0]
  const last = rows.value[rows.value.length - 1]
  return first && last ? first.ms - last.ms : 0
})
</script>

<template>
  <div class="rounds">
    <div class="rounds__controls">
      <div class="rounds__presets" role="group" aria-label="Готовые сети">
        <v-chip
          v-for="preset in PRESETS"
          :key="preset.rtt"
          :variant="rtt === preset.rtt ? 'flat' : 'tonal'"
          :color="rtt === preset.rtt ? 'primary' : undefined"
          :aria-pressed="rtt === preset.rtt"
          @click="rtt = preset.rtt"
        >
          {{ preset.label }} · {{ preset.rtt }} мс
        </v-chip>
      </div>
      <div class="rounds__rtt">
        <span class="text-label-large">RTT: {{ rtt }} мс</span>
        <v-slider v-model="rtt" :min="10" :max="400" :step="10" color="primary" hide-details aria-label="RTT, миллисекунды" />
      </div>
      <v-btn class="rounds__run" color="primary" :prepend-icon="mdiPlay" @click="runId += 1">Проиграть по кругам</v-btn>
    </div>

    <div :key="runId" class="rounds__list" :class="{ 'rounds__list--animated': runId > 0 }">
      <div v-for="row in rows" :key="row.id" class="rounds__row">
        <div class="rounds__row-head">
          <span class="text-title-small font-weight-bold">{{ row.title }}</span>
          <span class="rounds__ms text-title-small">{{ row.ms }} мс</span>
        </div>
        <div class="rounds__track" :style="{ '--rounds-columns': MAX_BLOCKS }" aria-hidden="true">
          <span
            v-for="(block, index) in row.blocks"
            :key="index"
            class="rounds__block text-label-small"
            :class="`rounds__block--${block}`"
            :style="{ animationDelay: `${index * BLOCK_MS}ms`, animationDuration: `${BLOCK_MS}ms` }"
          >
            {{ BLOCK_LABELS[block] }}
          </span>
        </div>
        <div class="text-body-small text-medium-emphasis">
          {{ row.beforeRequest }} RTT до отправки запроса, первый байт ответа через {{ row.toFirstByte }} RTT
        </div>
      </div>
    </div>

    <p class="rounds__saving text-body-medium">
      На каждом новом соединении QUIC 0-RTT экономит <strong>{{ saving }} мс</strong> по сравнению с TCP + TLS 1.2.
    </p>
    <p class="rounds__footnote text-body-small text-medium-emphasis">
      DNS не считаем. TLS 1.2 — полное рукопожатие. TLS 1.3 поверх TCP тоже умеет 0-RTT при повторном заходе, но
      TCP-рукопожатие всё равно стоит 1 RTT.
    </p>
  </div>
</template>

<style scoped>
.rounds {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.rounds__controls {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.rounds__presets {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.rounds__rtt {
  display: grid;
  grid-template-columns: 104px minmax(0, 1fr);
  align-items: center;
  gap: 8px;
}

.rounds__run {
  align-self: flex-start;
}

.rounds__list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.rounds__row {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.rounds__row-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.rounds__ms {
  font-variant-numeric: tabular-nums;
}

.rounds__track {
  display: grid;
  grid-template-columns: repeat(var(--rounds-columns), minmax(0, 1fr));
  gap: 4px;
}

.rounds__block {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 28px;
  padding: 0 4px;
  border-radius: 6px;
  overflow: hidden;
  white-space: nowrap;
  font-weight: 700;
  color: rgb(var(--v-theme-on-primary));
}

.rounds__list--animated .rounds__block {
  transform-origin: left center;
  animation-name: rounds-fill;
  animation-timing-function: linear;
  animation-fill-mode: both;
}

.rounds__block--tcp {
  background: rgb(var(--v-theme-phase-transport));
}

.rounds__block--tls {
  background: rgb(var(--v-theme-phase-security));
}

.rounds__block--quic {
  background: linear-gradient(90deg, rgb(var(--v-theme-phase-transport)), rgb(var(--v-theme-phase-security)));
}

.rounds__block--request {
  background: rgb(var(--v-theme-phase-http));
}

.rounds__saving,
.rounds__footnote {
  margin: 0;
}

@keyframes rounds-fill {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .rounds__list--animated .rounds__block {
    animation: none;
  }
}
</style>
