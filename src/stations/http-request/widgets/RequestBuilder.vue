<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import RawMessage from './RawMessage.vue'
import {
  buildCurl,
  buildFetch,
  buildRaw,
  builderMethods,
  hasBody,
  sampleBodies,
  type BodyFormat,
  type BuilderMethod,
  type BuilderState,
} from './builder'

const method = shallowRef<BuilderMethod>('GET')
const path = shallowRef('/api/cart')
const language = shallowRef(false)
const auth = shallowRef(false)
const cookie = shallowRef(true)
const format = shallowRef<BodyFormat>('json')
const body = shallowRef(sampleBodies.json)

const state = computed<BuilderState>(() => ({
  method: method.value,
  path: path.value,
  language: language.value,
  auth: auth.value,
  cookie: cookie.value,
  format: format.value,
  body: body.value,
}))

const raw = computed(() => buildRaw(state.value))
const fetchCode = computed(() => buildFetch(state.value))
const curlCode = computed(() => buildCurl(state.value))
const withBody = computed(() => hasBody(method.value))

const toggles = [
  { model: language, label: 'Accept-Language' },
  { model: auth, label: 'Authorization' },
  { model: cookie, label: 'Cookie' },
]

const formats: { id: BodyFormat; label: string }[] = [
  { id: 'json', label: 'JSON' },
  { id: 'form', label: 'Форма' },
]

function setFormat(next: BodyFormat) {
  if (next === format.value) return
  format.value = next
  body.value = sampleBodies[next]
}
</script>

<template>
  <div class="builder">
    <div class="builder__controls">
      <div class="builder__group" role="group" aria-label="Метод">
        <span class="builder__label text-label-large">Метод</span>
        <div class="builder__chips">
          <v-btn
            v-for="item in builderMethods"
            :key="item"
            class="builder__mono"
            size="small"
            :variant="method === item ? 'flat' : 'outlined'"
            :color="method === item ? 'primary' : undefined"
            :aria-pressed="method === item"
            @click="method = item"
          >
            {{ item }}
          </v-btn>
        </div>
      </div>

      <v-text-field
        v-model="path"
        class="builder__mono"
        label="Путь"
        density="compact"
        variant="outlined"
        hide-details
        spellcheck="false"
        autocomplete="off"
      />

      <div class="builder__group" role="group" aria-label="Заголовки">
        <span class="builder__label text-label-large">Заголовки</span>
        <div class="builder__chips">
          <v-btn
            v-for="toggle in toggles"
            :key="toggle.label"
            class="builder__mono"
            size="small"
            :variant="toggle.model.value ? 'flat' : 'outlined'"
            :color="toggle.model.value ? 'secondary' : undefined"
            :aria-pressed="toggle.model.value"
            @click="toggle.model.value = !toggle.model.value"
          >
            {{ toggle.model.value ? '−' : '+' }} {{ toggle.label }}
          </v-btn>
        </div>
      </div>

      <template v-if="withBody">
        <div class="builder__group" role="group" aria-label="Формат тела">
          <span class="builder__label text-label-large">Тело</span>
          <div class="builder__chips">
            <v-btn
              v-for="item in formats"
              :key="item.id"
              size="small"
              :variant="format === item.id ? 'flat' : 'outlined'"
              :color="format === item.id ? 'primary' : undefined"
              :aria-pressed="format === item.id"
              @click="setFormat(item.id)"
            >
              {{ item.label }}
            </v-btn>
          </div>
        </div>
        <v-textarea
          v-model="body"
          class="builder__mono"
          label="Тело запроса"
          rows="2"
          auto-grow
          density="compact"
          variant="outlined"
          hide-details
          spellcheck="false"
        />
      </template>
      <p v-else class="builder__note text-body-small text-medium-emphasis">
        {{ method === 'GET' ? 'У GET тела нет' : 'У DELETE тело обычно не шлют' }} — выбери POST, PUT или PATCH, чтобы его добавить.
      </p>
    </div>

    <section class="builder__section">
      <h3 class="builder__title text-title-small">Что уйдёт по сети</h3>
      <RawMessage :lines="raw" label="Строки запроса" />
    </section>

    <div class="builder__code-grid">
      <section class="builder__section">
        <h3 class="builder__title text-title-small">То же из JS</h3>
        <pre class="builder__code">{{ fetchCode }}</pre>
      </section>
      <section class="builder__section">
        <h3 class="builder__title text-title-small">То же из терминала</h3>
        <pre class="builder__code">{{ curlCode }}</pre>
      </section>
    </div>
  </div>
</template>

<style scoped>
.builder {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.builder__controls {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.builder__group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.builder__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.builder__mono :deep(input),
.builder__mono :deep(textarea),
.builder__mono :deep(.v-btn__content) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.builder__note {
  margin: 0;
}

.builder__section {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.builder__title {
  margin: 0;
}

.builder__code-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 16px;
}

.builder__code {
  margin: 0;
  padding: 12px;
  border-radius: 12px;
  background: rgb(var(--v-theme-background));
  border: 1px solid color-mix(in srgb, rgb(var(--v-theme-on-surface)) 12%, transparent);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.8125rem;
  line-height: 1.5;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
