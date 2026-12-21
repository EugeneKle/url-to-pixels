<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { mdiEyeOutline, mdiSend } from '@mdi/js'
import NoteBlock from '@/components/NoteBlock.vue'
import FactList from '@/lab/FactList.vue'
import StationLink from '@/lab/StationLink.vue'
import {
  cacheModes,
  corsSafelistedResponseHeaders,
  resolveLabUrl,
  runFetch,
  type FetchCacheMode,
  type FetchMethod,
  type FetchOutcome,
} from '@/lab/fetchLab'
import { formatBytes, formatMs } from '@/lab/format'
import { cacheStatus, cacheStatusLabels } from '@/lab/timing'
import type { Fact } from '@/lab/types'

interface Preset {
  id: string
  label: string
  url: string
  hint: string
}

const basePath = new URL('./', document.baseURI).pathname

const presets: Preset[] = [
  { id: 'page', label: 'Эта страница', url: './', hint: 'HTML этого сайта' },
  { id: 'favicon', label: 'Иконка', url: './favicon.svg', hint: 'маленький SVG' },
  { id: 'missing', label: 'Нет такого файла', url: './no-such-file.txt', hint: 'ожидаем 404' },
  ...(basePath.length > 1
    ? [{ id: 'slash', label: 'Без слэша в конце', url: basePath.slice(0, -1), hint: 'на GitHub Pages ответит редиректом на адрес со слэшем' }]
    : []),
  { id: 'cors-ok', label: 'Чужой сайт с CORS', url: 'https://api.github.com/zen', hint: 'GitHub API разрешает чтение всем' },
  { id: 'cors-blocked', label: 'Чужой сайт без CORS', url: 'https://example.com/', hint: 'ответ JS не получит' },
]

const supported = typeof fetch === 'function' && typeof AbortController === 'function'

const urlInput = shallowRef(presets[0]!.url)
const method = shallowRef<FetchMethod>('GET')
const cache = shallowRef<FetchCacheMode>('default')
const running = shallowRef(false)
const outcome = shallowRef<FetchOutcome | null>(null)

const resolved = computed(() => resolveLabUrl(urlInput.value))
const activeHint = computed(() => presets.find((preset) => preset.url === urlInput.value)?.hint ?? '')
const cacheHint = computed(() => cacheModes.find((mode) => mode.value === cache.value)?.hint ?? '')

const responseTypeHints: Record<string, string> = {
  basic: 'свой origin: видны все заголовки, кроме Set-Cookie',
  cors: 'чужой origin разрешил чтение: видны только безопасные заголовки и те, что сервер открыл',
  opaque: 'запрос no-cors: ответ есть, но заглянуть в него нельзя',
  opaqueredirect: 'редирект, который JS не стал выполнять',
  error: 'сетевая ошибка',
}

async function send() {
  const url = resolved.value
  if (!url || running.value) return
  running.value = true
  outcome.value = null
  try {
    outcome.value = await runFetch(url, method.value, cache.value)
  } finally {
    running.value = false
  }
}

function pickPreset(preset: Preset) {
  urlInput.value = preset.url
  outcome.value = null
}

const responseFacts = computed<Fact[]>(() => {
  const result = outcome.value
  if (!result?.ok) return []
  const statusColor = result.status >= 400 ? 'error' : result.status >= 300 ? 'warning' : 'success'
  return [
    { label: 'Статус', value: `${result.status} ${result.statusText}`.trim(), color: statusColor, hint: result.statusText ? undefined : 'в HTTP/2 и 3 нет текста статуса' },
    { label: 'response.type', value: result.type, mono: true, hint: responseTypeHints[result.type] },
    { label: 'redirected', value: String(result.redirected), mono: true, hint: result.redirected ? 'был редирект' : 'без редиректа' },
    { label: 'Тело', value: formatBytes(result.bodySize), hint: 'после распаковки' },
    { label: 'Время в JS', value: formatMs(result.duration), hint: 'от fetch() до конца тела' },
  ]
})

const timingFacts = computed<Fact[]>(() => {
  const result = outcome.value
  const timing = result?.ok ? result.timing : null
  if (!timing) return []
  return [
    { label: 'Протокол', value: timing.nextHopProtocol || 'не указан', mono: true },
    { label: 'Откуда', value: cacheStatusLabels[cacheStatus(timing)] },
    { label: 'transferSize', value: formatBytes(timing.transferSize), hint: 'по сети, с заголовками' },
    { label: 'encodedBodySize', value: formatBytes(timing.encodedBodySize), hint: 'тело как пришло' },
    { label: 'duration', value: formatMs(timing.duration) },
    {
      label: 'Ожидание ответа',
      value: timing.responseStart > 0 && timing.requestStart > 0 ? formatMs(timing.responseStart - timing.requestStart) : '—',
      hint: 'requestStart → responseStart',
    },
  ]
})

const fallbackNote = computed(() => {
  const result = outcome.value
  if (!result?.ok || result.status !== 200) return ''
  const contentType = result.headers.find(([name]) => name === 'content-type')?.[1] ?? ''
  const path = resolveLabUrl(result.url)?.pathname ?? ''
  const askedForFile = /\.[a-z0-9]+$/i.test(path) && !/\.html?$/i.test(path)
  return askedForFile && contentType.startsWith('text/html')
    ? 'Просили файл, а пришёл HTML со статусом 200: так отвечает dev-сервер Vite (SPA fallback отдаёт index.html на любой адрес). На GitHub Pages тут будет честный 404.'
    : ''
})

const failedOrigin = computed(() => {
  const result = outcome.value
  return result && !result.ok ? (resolveLabUrl(result.url)?.origin ?? result.url) : ''
})

const hiddenHeaderNote = computed(() => {
  const result = outcome.value
  if (!result?.ok || result.type !== 'cors') return ''
  const extra = result.headers.filter(([name]) => !corsSafelistedResponseHeaders.includes(name)).map(([name]) => name)
  return extra.length
    ? `Сверх безопасного набора сервер открыл через Access-Control-Expose-Headers: ${extra.join(', ')}.`
    : 'Видны только безопасные заголовки — сервер ничего не открыл через Access-Control-Expose-Headers.'
})
</script>

<template>
  <div class="lab-experiment">
    <v-alert v-if="!supported" type="info" variant="tonal">В этом браузере нет fetch или AbortController — эксперимент недоступен.</v-alert>

    <template v-else>
      <p class="text-body-medium">
        Настоящий <code class="lab-mono">fetch()</code> из твоего браузера. Выбери адрес, режим кэша — и смотри, что
        вернулось и что видно JavaScript.
      </p>

      <div class="lab-row">
        <v-chip
          v-for="preset in presets"
          :key="preset.id"
          size="small"
          :variant="urlInput === preset.url ? 'flat' : 'outlined'"
          :color="urlInput === preset.url ? 'primary' : undefined"
          @click="pickPreset(preset)"
        >
          {{ preset.label }}
        </v-chip>
      </div>

      <v-text-field
        v-model="urlInput"
        label="Адрес (можно относительный)"
        variant="outlined"
        hide-details="auto"
        autocomplete="off"
        spellcheck="false"
        autocapitalize="off"
        :hint="resolved ? `→ ${resolved.href}${activeHint ? ` — ${activeHint}` : ''}` : ''"
        persistent-hint
        :error-messages="resolved ? [] : ['Не получается превратить это в адрес']"
        class="fetch-lab__input"
        @keydown.enter="send"
      />

      <div class="fetch-lab__options">
        <v-btn-toggle v-model="method" mandatory density="comfortable" variant="outlined" divided color="primary" aria-label="Метод">
          <v-btn value="GET">GET</v-btn>
          <v-btn value="HEAD">HEAD</v-btn>
        </v-btn-toggle>
        <v-select
          v-model="cache"
          :items="cacheModes"
          item-title="title"
          item-value="value"
          label="cache"
          variant="outlined"
          density="comfortable"
          hide-details
          class="fetch-lab__cache"
        />
      </div>
      <p class="text-body-small text-medium-emphasis">{{ cacheHint }}</p>

      <div class="lab-row">
        <v-btn color="primary" variant="flat" :prepend-icon="mdiSend" :loading="running" :disabled="!resolved" @click="send">
          Отправить
        </v-btn>
      </div>

      <div aria-live="polite" class="lab-experiment">
        <template v-if="outcome?.ok">
          <FactList :facts="responseFacts" />
          <div class="text-body-small text-medium-emphasis lab-mono">{{ outcome.url }}</div>
          <v-alert v-if="fallbackNote" type="info" variant="tonal" density="compact">{{ fallbackNote }}</v-alert>

          <h3 class="lab-experiment__subtitle text-title-medium">Заголовки ответа, которые видит JS ({{ outcome.headers.length }})</h3>
          <v-table density="compact" class="fetch-lab__headers">
            <tbody>
              <tr v-for="[name, value] in outcome.headers" :key="name">
                <th scope="row" class="lab-mono">{{ name }}</th>
                <td class="lab-mono">{{ value }}</td>
              </tr>
            </tbody>
          </v-table>
          <p v-if="hiddenHeaderNote" class="text-body-medium">{{ hiddenHeaderNote }}</p>

          <h3 class="lab-experiment__subtitle text-title-medium">Запись в Resource Timing</h3>
          <FactList v-if="timingFacts.length" :facts="timingFacts" />
          <p v-else class="text-body-medium text-medium-emphasis">
            Запись не нашлась: браузер мог её не создать (например, буфер Resource Timing переполнен) — загляни во вкладку
            Network.
          </p>
        </template>

        <v-alert v-else-if="outcome" :type="outcome.reason === 'timeout' ? 'warning' : 'error'" variant="tonal">
          <template v-if="outcome.reason === 'cors'">
            <div class="lab-note">
              <p>
                <strong>Это CORS в действии.</strong> У этой страницы и {{ failedOrigin }} разные origin, а сервер не
                прислал <code class="lab-mono">Access-Control-Allow-Origin</code> для нас. Браузер спрятал ответ от JavaScript.
              </p>
              <p>
                Запрос при этом мог дойти до сервера и даже получить 200 — открой Network, там будет пометка CORS. Ещё такая
                ошибка бывает без сети, при опечатке в домене или из-за блокировщика рекламы.
              </p>
            </div>
          </template>
          <template v-else-if="outcome.reason === 'mixed-content'">
            Страница открыта по HTTPS, а адрес — http://. Браузер блокирует такой «смешанный контент»: незашифрованный запрос
            выдал бы данные по дороге.
          </template>
          <template v-else-if="outcome.reason === 'timeout'">Ответа нет 15 секунд — запрос отменён.</template>
          <template v-else>Сетевая ошибка: сервер недоступен или соединение оборвалось.</template>
          <div class="text-body-small lab-mono mt-2">{{ outcome.message }} · {{ formatMs(outcome.duration) }}</div>
        </v-alert>
      </div>

      <NoteBlock label="Что заметить" :icon="mdiEyeOutline" color="secondary">
        <div class="lab-note">
          <p>
            Отправь «Эта страница» с force-cache два раза: во второй раз transferSize станет 0. С no-cache JS увидит 200, а
            по сети пройдут только заголовки (304). У чужого сайта с CORS заголовков почти не видно.
          </p>
          <div class="lab-row">
            <StationLink id="http-request" />
            <StationLink id="http-response" />
            <StationLink id="caching-cookies" />
          </div>
        </div>
      </NoteBlock>
    </template>
  </div>
</template>

<style scoped>
.fetch-lab__input :deep(input) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.9rem;
}

.fetch-lab__input :deep(.v-messages__message) {
  overflow-wrap: anywhere;
}

.fetch-lab__options {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.fetch-lab__cache {
  flex: 1 1 180px;
  max-width: 260px;
}

.fetch-lab__headers {
  background: transparent;
}

.fetch-lab__headers th {
  width: 40%;
  font-weight: 600;
  vertical-align: top;
  padding-top: 6px !important;
  padding-bottom: 6px !important;
}

.fetch-lab__headers td {
  overflow-wrap: anywhere;
  vertical-align: top;
  padding-top: 6px !important;
  padding-bottom: 6px !important;
}

@media (max-width: 599px) {
  .fetch-lab__headers tr {
    display: block;
    padding: 6px 0;
    border-bottom: thin solid rgba(var(--v-border-color), var(--v-border-opacity));
  }

  .fetch-lab__headers th,
  .fetch-lab__headers td {
    display: block;
    width: auto;
    height: auto !important;
    padding: 0 !important;
    border: 0 !important;
  }
}
</style>
