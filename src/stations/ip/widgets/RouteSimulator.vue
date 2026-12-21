<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, useId } from 'vue'
import { mdiEmailFastOutline, mdiLaptop, mdiMapSearchOutline, mdiRouterNetwork, mdiServer } from '@mdi/js'
import { ROUTE, sendPacket, traceroute, type SendResult, type TraceLine } from './route'

const TTL_OPTIONS = [1, 2, 3, 4, 5, 64]
const HOP_MS = 650
const routerCount = ROUTE.filter((node) => node.router).length

const ttl = shallowRef(3)
const result = shallowRef<SendResult | null>(null)
const revealed = shallowRef(0)
const trace = shallowRef<TraceLine[]>([])
const traceShown = shallowRef(0)
const reducedMotion = shallowRef(false)
const labelId = useId()

let timer: ReturnType<typeof setTimeout> | undefined

const totalSteps = computed(() => (result.value ? result.value.hops.length + (result.value.delivered ? 1 : 0) : 0))
const sending = computed(() => result.value !== null && revealed.value < totalSteps.value)
const tracing = computed(() => traceShown.value < trace.value.length)
const busy = computed(() => sending.value || tracing.value)
const finished = computed(() => result.value !== null && !sending.value)
const lastHop = computed(() => result.value?.hops.at(-1))

type NodeState = 'idle' | 'start' | 'passed' | 'dropped' | 'arrived'

function stateOf(index: number): NodeState {
  const current = result.value
  if (!current) return 'idle'
  if (index === 0) return 'start'
  if (index === ROUTE.length - 1) return current.delivered && revealed.value > current.hops.length ? 'arrived' : 'idle'
  const hop = current.hops.find((item) => item.node === index)
  if (!hop || revealed.value < index) return 'idle'
  return hop.dropped ? 'dropped' : 'passed'
}

function packetHere(index: number): boolean {
  if (!result.value) return false
  return index === Math.min(revealed.value, ROUTE.length - 1) && stateOf(index) !== 'dropped'
}

function ttlBadge(index: number): string | null {
  const hop = result.value?.hops.find((item) => item.node === index)
  if (!hop || revealed.value < index) return null
  return `TTL ${hop.ttlIn} → ${hop.ttlOut}`
}

function iconOf(index: number): string {
  if (index === 0) return mdiLaptop
  return ROUTE[index]?.router ? mdiRouterNetwork : mdiServer
}

function clearTimer() {
  if (timer !== undefined) {
    clearTimeout(timer)
    timer = undefined
  }
}

function advance(step: () => boolean) {
  clearTimer()
  if (reducedMotion.value) {
    while (step()) {
      /* reveal everything at once */
    }
    return
  }
  timer = setTimeout(() => {
    if (step()) advance(step)
  }, HOP_MS)
}

function send() {
  trace.value = []
  traceShown.value = 0
  result.value = sendPacket(routerCount, ttl.value)
  revealed.value = 0
  advance(() => {
    revealed.value += 1
    return revealed.value < totalSteps.value
  })
}

function runTraceroute() {
  result.value = null
  revealed.value = 0
  trace.value = traceroute(routerCount)
  traceShown.value = 0
  advance(() => {
    traceShown.value += 1
    return traceShown.value < trace.value.length
  })
}

onMounted(() => {
  reducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
})

onBeforeUnmount(clearTimer)
</script>

<template>
  <div class="route">
    <div class="route__controls">
      <span :id="labelId" class="text-label-large">TTL пакета</span>
      <v-btn-toggle
        v-model="ttl"
        class="route__ttl"
        mandatory
        divided
        variant="outlined"
        density="comfortable"
        color="phase-network"
        :aria-labelledby="labelId"
        :disabled="busy"
      >
        <v-btn v-for="option in TTL_OPTIONS" :key="option" :value="option" class="route__ttl-option">{{ option }}</v-btn>
      </v-btn-toggle>
      <div class="route__actions">
        <v-btn color="primary" :prepend-icon="mdiEmailFastOutline" :disabled="busy" @click="send">Отправить</v-btn>
        <v-btn variant="tonal" :prepend-icon="mdiMapSearchOutline" :disabled="busy" @click="runTraceroute">traceroute</v-btn>
      </div>
    </div>

    <ol class="route__path" aria-label="Маршрут пакета">
      <li
        v-for="(node, index) in ROUTE"
        :key="node.address"
        class="route__node"
        :class="[`route__node--${stateOf(index)}`, { 'route__node--here': packetHere(index) }]"
      >
        <v-avatar class="route__avatar" size="36">
          <v-icon :icon="iconOf(index)" size="20" />
        </v-avatar>
        <div class="route__text">
          <span class="text-label-large">{{ node.label }}</span>
          <code class="route__address text-body-small">{{ node.address }}</code>
        </div>
        <span v-if="ttlBadge(index)" class="route__badge text-label-medium">{{ ttlBadge(index) }}</span>
        <span v-else-if="stateOf(index) === 'arrived'" class="route__badge text-label-medium">дошёл</span>
      </li>
    </ol>

    <div aria-live="polite">
      <div v-if="finished && result && !result.delivered && lastHop" class="route__result route__result--dropped text-body-medium">
        <strong>{{ ROUTE[lastHop.node]?.label }}</strong>: TTL стал 0, пакет выброшен. Назад тебе летит служебное сообщение ICMP
        «Time Exceeded» с адресом <code>{{ ROUTE[lastHop.node]?.address }}</code> — так ты узнал, кто стоит {{ lastHop.node }}-м на пути.
      </div>
      <div v-else-if="finished && result?.delivered" class="route__result route__result--arrived text-body-medium">
        Дошёл! Роутеров на пути {{ routerCount }}, каждый отнял по единице: на сервер пакет прибыл с TTL = {{ result.arrivalTtl }}.
      </div>
    </div>

    <div v-if="trace.length > 0" class="route__trace">
      <p class="route__trace-title text-body-medium">
        <code>traceroute 203.0.113.10</code> — пакеты с TTL = 1, 2, 3… Каждый умирает на шаг дальше, и ответ выдаёт очередной роутер:
      </p>
      <table class="route__table text-body-small">
        <thead>
          <tr>
            <th scope="col">TTL</th>
            <th scope="col">Кто ответил</th>
            <th scope="col" class="route__ms">время</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="line in trace.slice(0, traceShown)" :key="line.ttl">
            <td>{{ line.ttl }}</td>
            <td>
              <code>{{ ROUTE[line.node]?.address }}</code>
              <span class="text-medium-emphasis"> · {{ ROUTE[line.node]?.label }}</span>
            </td>
            <td class="route__ms">{{ ROUTE[line.node]?.rttMs }} мс</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.route {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.route__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 12px;
}

.route__ttl-option {
  min-width: 44px;
  padding-inline: 8px;
}

.route__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.route__path {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.route__path::before {
  content: '';
  position: absolute;
  top: 24px;
  bottom: 24px;
  left: 25px;
  border-left: 2px dashed rgba(var(--v-theme-on-surface), 0.25);
}

.route__node {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 6px 8px;
  border-radius: 12px;
  transition: background-color 200ms ease;
}

.route__avatar {
  flex: none;
  background: rgb(var(--v-theme-surface-light));
  color: rgba(var(--v-theme-on-surface), 0.7);
}

.route__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.route__address {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.route__badge {
  margin-left: auto;
  padding: 2px 8px;
  border-radius: 8px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  background: color-mix(in srgb, rgb(var(--route-color, var(--v-theme-phase-network))) 18%, transparent);
  color: rgb(var(--route-color, var(--v-theme-phase-network)));
}

.route__node--passed .route__avatar,
.route__node--start .route__avatar {
  background: color-mix(in srgb, rgb(var(--v-theme-phase-network)) 22%, transparent);
  color: rgb(var(--v-theme-phase-network));
}

.route__node--dropped {
  --route-color: var(--v-theme-error);
  background: color-mix(in srgb, rgb(var(--v-theme-error)) 12%, transparent);
}

.route__node--dropped .route__avatar {
  background: color-mix(in srgb, rgb(var(--v-theme-error)) 25%, transparent);
  color: rgb(var(--v-theme-error));
}

.route__node--arrived {
  --route-color: var(--v-theme-success);
  background: color-mix(in srgb, rgb(var(--v-theme-success)) 12%, transparent);
}

.route__node--arrived .route__avatar {
  background: color-mix(in srgb, rgb(var(--v-theme-success)) 25%, transparent);
  color: rgb(var(--v-theme-success));
}

.route__node--here .route__avatar {
  box-shadow: 0 0 0 3px rgb(var(--v-theme-phase-network));
}

.route__result {
  padding: 12px 16px;
  border-radius: 12px;
  border-left: 4px solid rgb(var(--route-color));
  background: color-mix(in srgb, rgb(var(--route-color)) 12%, transparent);
}

.route__result--dropped {
  --route-color: var(--v-theme-error);
}

.route__result--arrived {
  --route-color: var(--v-theme-success);
}

.route__result code,
.route__trace code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.route__trace {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.route__trace-title {
  margin: 0;
}

.route__table {
  width: 100%;
  border-collapse: collapse;
  font-variant-numeric: tabular-nums;
}

.route__table th,
.route__table td {
  padding: 6px 8px;
  border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.12);
  text-align: left;
  vertical-align: top;
}

.route__table th {
  font-weight: 600;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.route__table .route__ms {
  text-align: right;
  white-space: nowrap;
}

@media (prefers-reduced-motion: reduce) {
  .route__node {
    transition: none;
  }
}
</style>
