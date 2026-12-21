<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue'
import { mdiCached, mdiCloudDownloadOutline, mdiDatabaseCheckOutline, mdiRefresh } from '@mdi/js'
import {
  cacheControlValue,
  decideCache,
  formatDuration,
  type CacheInput,
  type CacheOutcome,
  type CacheOutcomeKind,
  type CachePolicy,
  type ReloadMode,
} from '../cacheModel'

const policies: CachePolicy[] = ['max-age', 'no-cache', 'no-store']
const maxAges = [
  { value: 60, label: '60 с' },
  { value: 3600, label: '1 час' },
  { value: 31536000, label: '1 год' },
]
const elapsedSteps = [0, 30, 300, 7200, 259200, 63072000]
const modes: { value: ReloadMode; label: string }[] = [
  { value: 'normal', label: 'Обычный заход' },
  { value: 'hard', label: 'Жёсткая перезагрузка' },
]

const view: Record<CacheOutcomeKind, { title: string; cost: string; color: string; icon: string }> = {
  cache: { title: 'Из кэша, без сети', cost: 'ноль сети', color: 'success', icon: mdiDatabaseCheckOutline },
  'not-modified': { title: '304 Not Modified', cost: 'круг до сервера, без тела', color: 'info', icon: mdiCached },
  full: { title: '200 OK, файл целиком', cost: 'круг до сервера + весь файл', color: 'warning', icon: mdiCloudDownloadOutline },
}

const policy = shallowRef<CachePolicy>('max-age')
const maxAgeSeconds = shallowRef(3600)
const etag = shallowRef(true)
const changedOnServer = shallowRef(false)
const elapsedIndex = shallowRef(1)
const mode = shallowRef<ReloadMode>('normal')
const outcome = shallowRef<CacheOutcome | null>(null)
const attempt = shallowRef(0)
const resultPanel = useTemplateRef<HTMLElement>('resultPanel')

const input = computed<CacheInput>(() => ({
  policy: policy.value,
  maxAgeSeconds: maxAgeSeconds.value,
  etag: etag.value,
  changedOnServer: changedOnServer.value,
  elapsedSeconds: elapsedSteps[elapsedIndex.value] ?? 0,
  mode: mode.value,
}))

const header = computed(() => cacheControlValue(policy.value, maxAgeSeconds.value))
const result = computed(() => (outcome.value ? view[outcome.value.kind] : null))

watch(input, () => {
  outcome.value = null
})

async function requestAgain() {
  outcome.value = decideCache(input.value)
  attempt.value += 1
  await nextTick()
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  resultPanel.value?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' })
}
</script>

<template>
  <div class="cache-sim">
    <div class="cache-sim__header">
      <div class="text-label-medium text-medium-emphasis">Первый ответ сервера, уже лежит в кэше</div>
      <code class="cache-sim__code">Cache-Control: {{ header }}</code>
      <code v-if="etag" class="cache-sim__code">ETag: "a1b2"</code>
    </div>

    <div class="cache-sim__field">
      <div class="text-label-large">Cache-Control</div>
      <v-chip-group v-model="policy" mandatory column color="primary" aria-label="Значение Cache-Control">
        <v-chip v-for="item in policies" :key="item" :value="item" filter variant="outlined">
          <code>{{ item }}</code>
        </v-chip>
      </v-chip-group>
    </div>

    <div v-if="policy === 'max-age'" class="cache-sim__field">
      <div class="text-label-large">Сколько копия свежая</div>
      <v-chip-group v-model="maxAgeSeconds" mandatory column color="primary" aria-label="Значение max-age">
        <v-chip v-for="item in maxAges" :key="item.value" :value="item.value" filter variant="outlined">
          {{ item.label }}
        </v-chip>
      </v-chip-group>
    </div>

    <div class="cache-sim__switches">
      <v-switch v-model="etag" color="primary" density="compact" hide-details inset>
        <template #label>Сервер присылает&nbsp;<code>ETag</code></template>
      </v-switch>
      <v-switch v-model="changedOnServer" color="primary" density="compact" hide-details inset label="Файл на сервере уже изменился" />
    </div>

    <div class="cache-sim__field">
      <div class="cache-sim__elapsed">
        <span class="text-label-large">Сколько прошло с первого запроса</span>
        <strong class="text-title-medium">{{ formatDuration(input.elapsedSeconds) }}</strong>
      </div>
      <v-slider
        v-model="elapsedIndex"
        :min="0"
        :max="elapsedSteps.length - 1"
        :step="1"
        show-ticks="always"
        color="primary"
        hide-details
        aria-label="Сколько прошло времени"
        :aria-valuetext="formatDuration(input.elapsedSeconds)"
      />
    </div>

    <div class="cache-sim__field">
      <div class="text-label-large">Как открываем</div>
      <v-chip-group v-model="mode" mandatory column color="primary" aria-label="Как открываем страницу">
        <v-chip v-for="item in modes" :key="item.value" :value="item.value" filter variant="outlined">
          {{ item.label }}
        </v-chip>
      </v-chip-group>
    </div>

    <v-btn color="primary" size="large" :prepend-icon="mdiRefresh" class="cache-sim__go" @click="requestAgain">
      Запросить снова
    </v-btn>

    <div ref="resultPanel" class="cache-sim__result" aria-live="polite">
      <div
        v-if="outcome && result"
        :key="attempt"
        class="cache-sim__card"
        :style="{ '--accent': `var(--v-theme-${result.color})` }"
      >
        <div class="cache-sim__title">
          <v-icon :icon="result.icon" :color="result.color" />
          <strong class="text-title-medium">{{ result.title }}</strong>
          <v-chip size="small" variant="tonal" :color="result.color">{{ result.cost }}</v-chip>
        </div>
        <p class="text-body-medium cache-sim__reason">{{ outcome.reason }}</p>
        <div v-if="outcome.request.length" class="cache-sim__exchange">
          <div>
            <div class="text-label-medium text-medium-emphasis">Запрос</div>
            <code v-for="line in outcome.request" :key="line" class="cache-sim__code">{{ line }}</code>
          </div>
          <div>
            <div class="text-label-medium text-medium-emphasis">Ответ</div>
            <code v-for="line in outcome.response" :key="line" class="cache-sim__code">{{ line }}</code>
          </div>
        </div>
        <p v-else class="text-body-medium text-medium-emphasis cache-sim__reason">В сеть не ушло ни байта.</p>
      </div>
      <p v-else class="text-body-medium text-medium-emphasis cache-sim__placeholder">
        Настрой условия и нажми «Запросить снова».
      </p>
    </div>
  </div>
</template>

<style scoped>
.cache-sim {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.cache-sim p {
  margin: 0;
}

.cache-sim code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.875em;
}

.cache-sim__header {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 12px 16px;
  border-radius: 12px;
  background: rgb(var(--v-theme-surface-light));
}

.cache-sim__code {
  display: block;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.875rem;
  overflow-wrap: anywhere;
}

.cache-sim__field {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.cache-sim__switches {
  display: flex;
  flex-wrap: wrap;
  gap: 0 24px;
}

.cache-sim__elapsed {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px 12px;
}

.cache-sim__go {
  align-self: flex-start;
}

.cache-sim__result {
  min-height: 96px;
  scroll-margin-top: 80px;
  scroll-margin-bottom: 112px;
}

.cache-sim__card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 16px;
  border-left: 4px solid rgb(var(--accent));
  border-radius: 12px;
  background: color-mix(in srgb, rgb(var(--accent)) 12%, transparent);
  animation: cache-sim-in 220ms ease-out;
}

.cache-sim__title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.cache-sim__exchange {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 10px 16px;
}

.cache-sim__placeholder {
  padding: 12px 16px;
  border: 1px dashed rgba(var(--v-theme-on-surface), 0.25);
  border-radius: 12px;
}

@keyframes cache-sim-in {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cache-sim__card {
    animation: none;
  }
}
</style>
