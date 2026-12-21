<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { mdiLaptop, mdiPower, mdiRestart, mdiSend, mdiServer, mdiServerNetwork, mdiSwapHorizontal, mdiWeb } from '@mdi/js'
import {
  CACHE_LAYERS,
  COST_MS,
  EMPTY_CACHES,
  clearLayers,
  liveEntry,
  lookup,
  secondsLeft,
  type AnswerSource,
  type CacheLayer,
  type Caches,
  type Lookup,
} from '../cache'

const TTL_MS = 30_000
const IPS = ['203.0.113.10', '198.51.100.7'] as const

const LAYER_INFO: Record<AnswerSource, { title: string; hint: string; icon: string; short: string }> = {
  browser: { title: 'Кэш браузера', hint: 'пока браузер открыт', icon: mdiWeb, short: 'кэш браузера' },
  os: { title: 'Кэш ОС', hint: 'общий для всех программ', icon: mdiLaptop, short: 'кэш ОС' },
  resolver: { title: 'Резолвер', hint: 'провайдер или 1.1.1.1', icon: mdiServerNetwork, short: 'кэш резолвера' },
  authoritative: { title: 'Авторитетный сервер', hint: 'через root и .com', icon: mdiServer, short: 'авторитетный сервер' },
}

const now = shallowRef(Date.now())
const caches = shallowRef<Caches>(EMPTY_CACHES)
const authoritativeIp = shallowRef<string>(IPS[0])
const last = shallowRef<Lookup | null>(null)
const requests = shallowRef(0)
const fullLookups = shallowRef(0)
const event = shallowRef('')

let ticker: ReturnType<typeof setInterval> | undefined

const rows = computed(() =>
  CACHE_LAYERS.map((layer) => {
    const entry = liveEntry(caches.value[layer], now.value)
    return {
      layer,
      entry,
      left: secondsLeft(entry, now.value),
      percent: entry ? ((entry.expiresAt - now.value) / entry.ttlMs) * 100 : 0,
      stale: entry !== null && entry.ip !== authoritativeIp.value,
    }
  }),
)

const staleSecondsLeft = computed(() => {
  const row = rows.value.find((item) => item.stale)
  return row ? row.left : 0
})

const summary = computed(() => {
  const value = last.value
  if (!value) return ''
  const info = LAYER_INFO[value.source]
  return `Запрос №${requests.value}: ответил ${info.short} — ${value.ip}, ≈ ${value.costMs} мс.`
})

const lastIsStale = computed(() => last.value !== null && last.value.ip !== authoritativeIp.value)

function request() {
  now.value = Date.now()
  const result = lookup(caches.value, now.value, authoritativeIp.value, TTL_MS)
  caches.value = result.caches
  last.value = result
  requests.value += 1
  if (result.source === 'authoritative') fullLookups.value += 1
  event.value = ''
}

function clear(layers: readonly CacheLayer[], message: string) {
  caches.value = clearLayers(caches.value, layers)
  event.value = message
}

function changeIp() {
  authoritativeIp.value = authoritativeIp.value === IPS[0] ? IPS[1] : IPS[0]
  event.value = `Сайт переехал: авторитетный сервер теперь отвечает ${authoritativeIp.value}. Кэши об этом не знают.`
}

onMounted(() => {
  ticker = setInterval(() => (now.value = Date.now()), 250)
})

onBeforeUnmount(() => clearInterval(ticker))
</script>

<template>
  <div class="dns-cache">
    <div class="dns-cache__meta text-label-medium text-medium-emphasis">
      <span>TTL записи: {{ TTL_MS / 1000 }} с (в жизни — минуты и часы)</span>
      <span>До авторитетного дошло: {{ fullLookups }} из {{ requests }}</span>
    </div>

    <v-btn color="primary" size="large" :prepend-icon="mdiSend" class="dns-cache__main" @click="request">
      Открыть example.com
    </v-btn>

    <div class="dns-cache__actions">
      <v-btn
        variant="tonal"
        size="small"
        :prepend-icon="mdiRestart"
        @click="clear(['browser'], 'Браузер перезапущен: его кэш пуст. Кэш ОС и резолвер живы.')"
      >
        Перезапустить браузер
      </v-btn>
      <v-btn
        variant="tonal"
        size="small"
        :prepend-icon="mdiPower"
        @click="clear(['browser', 'os'], 'Компьютер перезагружен: кэши браузера и ОС пусты. Резолвер у провайдера ничего не заметил.')"
      >
        Перезагрузить компьютер
      </v-btn>
      <v-btn variant="tonal" size="small" color="warning" :prepend-icon="mdiSwapHorizontal" @click="changeIp">
        Сменить IP сайта
      </v-btn>
    </div>

    <div class="dns-cache__status text-body-medium" aria-live="polite">
      <p v-if="event">{{ event }}</p>
      <p v-else-if="summary">
        {{ summary }}
        <strong v-if="lastIsStale" class="dns-cache__warn">
          Это старый адрес! Сервер уже на {{ authoritativeIp }}, но кэш продержит прежний ещё {{ staleSecondsLeft }} с.
        </strong>
      </p>
      <p v-else class="text-medium-emphasis">Кэши пусты. Нажми «Открыть example.com».</p>
    </div>

    <ol class="dns-cache__layers" aria-label="Где ищется ответ, по порядку">
      <li
        v-for="row in rows"
        :key="row.layer"
        class="dns-cache__layer"
        :class="{ 'dns-cache__layer--answer': last?.source === row.layer }"
      >
        <v-icon :icon="LAYER_INFO[row.layer].icon" size="22" class="dns-cache__icon" />
        <div class="dns-cache__name">
          <span class="text-title-small">{{ LAYER_INFO[row.layer].title }}</span>
          <span class="text-body-small text-medium-emphasis">{{ LAYER_INFO[row.layer].hint }} · ≈ {{ COST_MS[row.layer] }} мс</span>
        </div>
        <div class="dns-cache__value">
          <template v-if="row.entry">
            <span class="dns-cache__ip">
              <code>{{ row.entry.ip }}</code>
              <v-chip v-if="row.stale" size="x-small" color="warning" variant="flat">устарел</v-chip>
            </span>
            <span class="text-body-small text-medium-emphasis dns-cache__left">ещё {{ row.left }} с</span>
          </template>
          <span v-else class="text-body-small text-medium-emphasis">пусто</span>
          <v-chip v-if="last?.source === row.layer" size="x-small" color="success" variant="tonal">ответил</v-chip>
        </div>
        <v-progress-linear
          class="dns-cache__ttl"
          :model-value="row.percent"
          :color="row.stale ? 'warning' : 'phase-naming'"
          height="4"
          rounded
          aria-hidden="true"
        />
      </li>
      <li class="dns-cache__layer" :class="{ 'dns-cache__layer--answer': last?.source === 'authoritative' }">
        <v-icon :icon="LAYER_INFO.authoritative.icon" size="22" class="dns-cache__icon" />
        <div class="dns-cache__name">
          <span class="text-title-small">{{ LAYER_INFO.authoritative.title }}</span>
          <span class="text-body-small text-medium-emphasis">
            {{ LAYER_INFO.authoritative.hint }} · ≈ {{ COST_MS.authoritative }} мс
          </span>
        </div>
        <div class="dns-cache__value">
          <span class="dns-cache__ip"><code>{{ authoritativeIp }}</code></span>
          <span class="text-body-small text-medium-emphasis">источник правды</span>
          <v-chip v-if="last?.source === 'authoritative'" size="x-small" color="success" variant="tonal">ответил</v-chip>
        </div>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.dns-cache {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.dns-cache p {
  margin: 0;
}

.dns-cache__meta {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 4px 16px;
  font-variant-numeric: tabular-nums;
}

.dns-cache__main {
  align-self: flex-start;
}

.dns-cache__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.dns-cache__status {
  min-height: 48px;
  padding: 10px 14px;
  border-radius: 12px;
  background: rgb(var(--v-theme-surface-light));
}

.dns-cache__warn {
  display: block;
  margin-top: 4px;
  color: rgb(var(--v-theme-warning));
}

.dns-cache__layers {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.dns-cache__layer {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 4px 12px;
  padding: 10px 12px;
  border: 2px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 12px;
  transition: border-color 200ms ease, background-color 200ms ease;
}

.dns-cache__layer--answer {
  border-color: rgb(var(--v-theme-success));
  background: color-mix(in srgb, rgb(var(--v-theme-success)) 8%, transparent);
}

.dns-cache__icon {
  opacity: 0.8;
}

.dns-cache__name {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.dns-cache__value {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  text-align: end;
}

.dns-cache__ip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.dns-cache__ip code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.875rem;
}

.dns-cache__left {
  font-variant-numeric: tabular-nums;
}

.dns-cache__ttl {
  grid-column: 1 / -1;
}

@media (max-width: 420px) {
  .dns-cache__layer {
    grid-template-columns: auto minmax(0, 1fr);
  }

  .dns-cache__value {
    grid-column: 2;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 8px;
    text-align: start;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dns-cache__layer {
    transition: none;
  }
}
</style>
