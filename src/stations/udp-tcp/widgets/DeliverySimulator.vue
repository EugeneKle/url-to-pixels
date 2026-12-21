<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { mdiSend } from '@mdi/js'
import { CHUNKS, countOutOfOrder, createRandom, simulateTcp, simulateUdp, type TcpResult, type UdpResult } from './delivery'

const SLOWDOWN = 4

const loss = shallowRef(20)
const run = shallowRef<{ udp: UdpResult; tcp: TcpResult } | null>(null)
const clock = shallowRef(0)
const reducedMotion = shallowRef(false)

let frame = 0

const endAt = computed(() => (run.value ? Math.max(run.value.udp.doneAt, run.value.tcp.doneAt) : 0))
const running = computed(() => run.value !== null && clock.value < endAt.value)

const udpVisible = computed(() => {
  if (!run.value) return []
  let highest = -1
  return run.value.udp.arrivals
    .filter((arrival) => arrival.at <= clock.value)
    .map((arrival) => {
      const late = arrival.index < highest
      highest = Math.max(highest, arrival.index)
      return { ...arrival, late }
    })
})
const udpDone = computed(() => run.value !== null && clock.value >= run.value.udp.doneAt)
const udpLate = computed(() => (run.value ? countOutOfOrder(run.value.udp.arrivals) : 0))

const tcpDelivered = computed(() => run.value?.tcp.deliveries.filter((item) => item.deliveredAt <= clock.value) ?? [])
const tcpBuffered = computed(
  () => run.value?.tcp.deliveries.filter((item) => item.arrivedAt <= clock.value && item.deliveredAt > clock.value).length ?? 0,
)
const tcpDone = computed(() => run.value !== null && clock.value >= run.value.tcp.doneAt)

const tcpStatus = computed(() => {
  const current = run.value
  if (!current) return ''
  if (tcpDone.value) return `всё дошло за ${current.tcp.doneAt} мс`
  if (clock.value < current.tcp.handshakeMs) return 'рукопожатие…'
  if (tcpBuffered.value > 0) return `ждём повтор, в буфере: ${tcpBuffered.value}`
  return 'данные идут…'
})

const udpStatus = computed(() => {
  const current = run.value
  if (!current) return ''
  if (!udpDone.value) return 'летят…'
  return current.udp.arrivals.length === 0 ? 'ничего не пришло' : `последняя пришла на ${current.udp.doneAt} мс`
})

function send() {
  cancelAnimationFrame(frame)
  const random = createRandom(Date.now())
  const ratio = loss.value / 100
  run.value = { udp: simulateUdp(CHUNKS.length, ratio, random), tcp: simulateTcp(CHUNKS.length, ratio, random) }
  if (reducedMotion.value) {
    clock.value = endAt.value
    return
  }
  clock.value = 0
  const start = performance.now()
  const tick = (now: number) => {
    clock.value = Math.min((now - start) / SLOWDOWN, endAt.value)
    if (clock.value < endAt.value) frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
}

onMounted(() => {
  reducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
})

onBeforeUnmount(() => cancelAnimationFrame(frame))
</script>

<template>
  <div class="delivery">
    <div class="delivery__source">
      <span class="text-label-large">Отправляем 7 кусочков:</span>
      <div class="delivery__words">
        <span v-for="(chunk, index) in CHUNKS" :key="index" class="delivery__word delivery__word--source text-body-medium">
          <span class="delivery__num">{{ index + 1 }}</span>{{ chunk }}
        </span>
      </div>
    </div>

    <div class="delivery__controls">
      <v-slider
        v-model="loss"
        class="delivery__slider"
        label="Потери"
        :min="0"
        :max="50"
        :step="5"
        color="phase-transport"
        hide-details
      >
        <template #append>
          <span class="delivery__loss text-label-large">{{ loss }}%</span>
        </template>
      </v-slider>
      <v-btn color="primary" :prepend-icon="mdiSend" :disabled="running" @click="send">
        {{ run ? 'Ещё раз' : 'Отправить' }}
      </v-btn>
    </div>

    <p v-if="run" class="delivery__clock text-label-large" aria-hidden="true">
      t = {{ Math.round(clock) }} мс <span class="text-medium-emphasis">· время замедлено в {{ SLOWDOWN }} раз</span>
    </p>

    <div class="delivery__panels" aria-live="polite">
      <section class="delivery__panel delivery__panel--udp">
        <header class="delivery__panel-head">
          <span class="delivery__tag text-label-large">UDP</span>
          <span class="text-label-medium text-medium-emphasis">{{ udpStatus }}</span>
        </header>
        <div class="delivery__words delivery__words--result">
          <span v-if="!run" class="text-body-medium text-medium-emphasis">Нажми «Отправить»</span>
          <span
            v-for="arrival in udpVisible"
            :key="arrival.index"
            class="delivery__word text-body-medium"
            :class="{ 'delivery__word--late': arrival.late }"
          >
            <span class="delivery__num">{{ arrival.index + 1 }}</span>{{ CHUNKS[arrival.index] }}
          </span>
        </div>
        <p v-if="run && udpDone" class="delivery__summary text-body-small">
          Дошло {{ run.udp.arrivals.length }} из {{ CHUNKS.length }}<template v-if="udpLate > 0">, не по порядку: {{ udpLate }}</template>.
          <template v-if="run.udp.lost.length > 0"> Получатель даже не знает, что чего-то не хватает.</template>
        </p>
      </section>

      <section class="delivery__panel delivery__panel--tcp">
        <header class="delivery__panel-head">
          <span class="delivery__tag text-label-large">TCP</span>
          <span class="text-label-medium text-medium-emphasis">{{ tcpStatus }}</span>
        </header>
        <div class="delivery__words delivery__words--result">
          <span v-if="!run" class="text-body-medium text-medium-emphasis">Нажми «Отправить»</span>
          <span v-for="item in tcpDelivered" :key="item.index" class="delivery__word text-body-medium" :class="{ 'delivery__word--retried': item.attempts > 1 }">
            <span class="delivery__num">{{ item.index + 1 }}</span>{{ CHUNKS[item.index] }}
          </span>
        </div>
        <p v-if="run && tcpDone" class="delivery__summary text-body-small">
          Всё по порядку. Повторных отправок: {{ run.tcp.retransmissions }}<template v-if="run.tcp.retransmissions > 0"> — каждая стоила ожидания</template>.
        </p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.delivery {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.delivery__source {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.delivery__words {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.delivery__words--result {
  min-height: 72px;
  align-content: flex-start;
}

.delivery__word {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px 2px 4px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: rgb(var(--v-theme-surface-bright));
  animation: delivery-pop 200ms ease-out;
}

.delivery__word--source {
  background: rgb(var(--v-theme-surface-light));
  animation: none;
}

.delivery__word--late {
  border-color: rgb(var(--v-theme-warning));
  background: color-mix(in srgb, rgb(var(--v-theme-warning)) 14%, transparent);
}

.delivery__word--retried {
  border-color: rgb(var(--v-theme-tertiary));
}

.delivery__num {
  min-width: 18px;
  padding: 0 4px;
  border-radius: 5px;
  background: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 12%, transparent);
  font-size: 0.75rem;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.delivery__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
}

.delivery__slider {
  flex: 1 1 220px;
  min-width: 200px;
}

.delivery__loss {
  min-width: 3ch;
  font-variant-numeric: tabular-nums;
}

.delivery__clock {
  margin: 0;
  font-variant-numeric: tabular-nums;
}

.delivery__panels {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 12px;
}

.delivery__panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border-radius: 12px;
  border-top: 4px solid rgb(var(--panel-color));
  background: rgb(var(--v-theme-surface-light));
}

.delivery__panel--udp {
  --panel-color: var(--v-theme-warning);
}

.delivery__panel--tcp {
  --panel-color: var(--v-theme-phase-transport);
}

.delivery__panel-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
}

.delivery__tag {
  font-weight: 700;
  color: rgb(var(--panel-color));
}

.delivery__summary {
  margin: 0;
}

@keyframes delivery-pop {
  from {
    opacity: 0;
    transform: scale(0.8);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .delivery__word {
    animation: none;
  }
}
</style>
