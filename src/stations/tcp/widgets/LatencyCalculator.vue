<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { buildTimeline, PLACES } from './latency'

const rtt = shallowRef(120)
const connection = shallowRef<'new' | 'reuse'>('new')
const tls = shallowRef(false)

const timeline = computed(() => buildTimeline(rtt.value, connection.value === 'reuse', tls.value))
const fullCost = computed(() => buildTimeline(rtt.value, false, tls.value).firstByteAt)
const saved = computed(() => fullCost.value - buildTimeline(rtt.value, true, tls.value).firstByteAt)
</script>

<template>
  <div class="latency">
    <div class="latency__places" role="group" aria-label="Где сервер">
      <v-btn
        v-for="place in PLACES"
        :key="place.label"
        size="small"
        color="phase-transport"
        :variant="rtt === place.rttMs ? 'flat' : 'tonal'"
        :aria-pressed="rtt === place.rttMs"
        @click="rtt = place.rttMs"
      >
        {{ place.label }}
      </v-btn>
    </div>

    <v-slider v-model="rtt" label="RTT" :min="1" :max="400" :step="1" color="phase-transport" hide-details>
      <template #append>
        <span class="latency__value text-label-large">{{ rtt }} мс</span>
      </template>
    </v-slider>

    <div class="latency__options">
      <v-btn-toggle v-model="connection" mandatory divided variant="outlined" density="comfortable" color="primary" aria-label="Соединение">
        <v-btn value="new">Новое соединение</v-btn>
        <v-btn value="reuse">Уже открыто</v-btn>
      </v-btn-toggle>
      <v-switch v-model="tls" color="phase-security" label="HTTPS: +TLS 1.3" hide-details inset density="compact" />
    </div>

    <div class="latency__numbers" aria-live="polite">
      <div class="latency__number">
        <span class="text-label-medium text-medium-emphasis">Первый байт запроса уйдёт через</span>
        <span class="latency__big">{{ timeline.requestLeavesAt }} мс</span>
      </div>
      <div class="latency__number">
        <span class="text-label-medium text-medium-emphasis">Первый байт ответа придёт через</span>
        <span class="latency__big">{{ timeline.firstByteAt }} мс</span>
      </div>
    </div>

    <div class="latency__bar" aria-hidden="true">
      <div
        v-for="phase in timeline.phases"
        :key="phase.id"
        class="latency__segment"
        :style="{ width: `${(phase.ms / fullCost) * 100}%`, '--segment-color': `var(--v-theme-${phase.color})` }"
      />
    </div>

    <ul class="latency__legend text-body-medium">
      <li v-for="phase in timeline.phases" :key="phase.id" :style="{ '--segment-color': `var(--v-theme-${phase.color})` }">
        <span class="latency__dot" />
        {{ phase.label }} — {{ phase.ms }} мс
      </li>
    </ul>

    <p class="latency__note text-body-medium">
      <template v-if="connection === 'reuse'">
        Рукопожатий нет: запрос уходит сразу. Экономия — {{ saved }} мс на каждом запросе к этому серверу.
      </template>
      <template v-else>
        Пока идёт рукопожатие, запрос ждёт. Переиспользуй соединение — и сэкономишь {{ saved }} мс.
      </template>
      <span class="text-medium-emphasis"> Без учёта DNS и времени работы сервера.</span>
    </p>
  </div>
</template>

<style scoped>
.latency {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.latency__places,
.latency__options {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
}

.latency__places {
  gap: 8px;
}

.latency__value {
  min-width: 6ch;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.latency__numbers {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
}

.latency__number {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 12px 16px;
  border-radius: 12px;
  background: rgb(var(--v-theme-surface-light));
}

.latency__big {
  font-size: 2rem;
  font-weight: 700;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}

.latency__bar {
  display: flex;
  gap: 3px;
  height: 28px;
  padding: 3px;
  border-radius: 10px;
  background: rgb(var(--v-theme-surface-light));
}

.latency__segment {
  border-radius: 7px;
  background: rgb(var(--segment-color));
  transition: width 250ms ease;
}

.latency__legend {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.latency__legend li {
  display: flex;
  align-items: center;
  gap: 8px;
}

.latency__dot {
  flex: none;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: rgb(var(--segment-color));
}

.latency__note {
  margin: 0;
}

@media (prefers-reduced-motion: reduce) {
  .latency__segment {
    transition: none;
  }
}
</style>
