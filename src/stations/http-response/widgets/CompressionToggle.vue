<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { encodings, formatKb, negotiate, resources, transferMs, type Encoding, type Resource } from './compression'

const resource = shallowRef<Resource>(resources[0] as Resource)
const accepted = shallowRef<Encoding[]>([...encodings])

const result = computed(() => negotiate(resource.value, accepted.value))
const share = computed(() => result.value.transferred / resource.value.size)
const saved = computed(() => Math.round((1 - share.value) * 100))

function toggle(encoding: Encoding) {
  accepted.value = accepted.value.includes(encoding)
    ? accepted.value.filter((item) => item !== encoding)
    : encodings.filter((item) => item === encoding || accepted.value.includes(item))
}
</script>

<template>
  <div class="compression">
    <div class="compression__group" role="group" aria-label="Файл">
      <span class="text-label-large">Файл</span>
      <div class="compression__chips">
        <v-btn
          v-for="item in resources"
          :key="item.id"
          size="small"
          class="compression__mono"
          :variant="resource.id === item.id ? 'flat' : 'outlined'"
          :color="resource.id === item.id ? 'primary' : undefined"
          :aria-pressed="resource.id === item.id"
          @click="resource = item"
        >
          {{ item.file }}
        </v-btn>
      </div>
    </div>

    <div class="compression__group" role="group" aria-label="Что умеет браузер">
      <span class="text-label-large">Что браузер умеет распаковать</span>
      <div class="compression__chips">
        <v-btn
          v-for="encoding in encodings"
          :key="encoding"
          size="small"
          class="compression__mono"
          :variant="accepted.includes(encoding) ? 'flat' : 'outlined'"
          :color="accepted.includes(encoding) ? 'secondary' : undefined"
          :aria-pressed="accepted.includes(encoding)"
          @click="toggle(encoding)"
        >
          {{ accepted.includes(encoding) ? '✓' : '+' }} {{ encoding }}
        </v-btn>
      </div>
    </div>

    <div class="compression__exchange">
      <div class="compression__side">
        <span class="text-label-medium text-medium-emphasis">Запрос</span>
        <pre class="compression__code">GET /{{ resource.file }} HTTP/1.1
{{ accepted.length ? `Accept-Encoding: ${accepted.join(', ')}` : '(без Accept-Encoding)' }}</pre>
      </div>
      <div class="compression__side">
        <span class="text-label-medium text-medium-emphasis">Ответ</span>
        <pre class="compression__code">HTTP/1.1 200 OK
Content-Type: {{ resource.mime }}
<span v-if="result.encoding" class="compression__hl">Content-Encoding: {{ result.encoding }}
</span>Content-Length: {{ result.transferred }}</pre>
      </div>
    </div>

    <p class="compression__reason text-body-medium">{{ result.reason }}</p>

    <div class="compression__devtools">
      <span class="text-label-medium text-medium-emphasis">Колонка Size в Network</span>
      <div class="compression__size">
        <strong>{{ formatKb(result.transferred) }}</strong>
        <span class="text-medium-emphasis"> / {{ formatKb(resource.size) }}</span>
      </div>
      <div class="compression__bar" role="img" :aria-label="`Передано ${formatKb(result.transferred)} из ${formatKb(resource.size)}`">
        <div class="compression__fill" :style="{ width: `${share * 100}%` }" />
      </div>
      <p class="text-body-small text-medium-emphasis">
        Первое — передано по сети, второе — размер после распаковки (в DevTools оба видны при включённых Big request rows).
        <template v-if="saved > 0">Сжатие сэкономило {{ saved }}%.</template>
        На канале 10 Мбит/с это ≈ {{ transferMs(result.transferred) }} мс чистой передачи.
      </p>
    </div>

    <p v-if="resource.compressed" class="text-body-small text-medium-emphasis compression__fineprint">
      Размеры примерные, для типичного минифицированного JS.
    </p>
  </div>
</template>

<style scoped>
.compression {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.compression__group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.compression__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.compression__mono :deep(.v-btn__content) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.compression__exchange {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 12px;
}

.compression__side {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.compression__code {
  margin: 0;
  padding: 10px 12px;
  border-radius: 10px;
  background: rgb(var(--v-theme-background));
  border: 1px solid color-mix(in srgb, rgb(var(--v-theme-on-surface)) 12%, transparent);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.8125rem;
  line-height: 1.5;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.compression__hl {
  color: rgb(var(--v-theme-secondary));
  font-weight: 700;
}

.compression__reason,
.compression__fineprint,
.compression__devtools p {
  margin: 0;
}

.compression__devtools {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 16px;
  border-radius: 12px;
  background: rgb(var(--v-theme-surface-light));
}

.compression__size {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 1.25rem;
}

.compression__bar {
  height: 12px;
  border-radius: 6px;
  background: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 12%, transparent);
  overflow: hidden;
}

.compression__fill {
  height: 100%;
  border-radius: 6px;
  background: rgb(var(--v-theme-phase-http));
  transition: width 300ms ease;
}

@media (prefers-reduced-motion: reduce) {
  .compression__fill {
    transition: none;
  }
}
</style>
