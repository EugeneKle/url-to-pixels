<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { mdiAlertCircleOutline, mdiEyeOutline } from '@mdi/js'
import NoteBlock from '@/components/NoteBlock.vue'
import StationLink from '@/lab/StationLink.vue'
import { parseUrl } from '@/lab/urlParts'

interface Preset {
  label: string
  input: string
  base: string
}

const presets: Preset[] = [
  {
    label: 'Всё сразу',
    input: 'https://user:pass@shop.example.com:8443/catalog/shoes?size=42&color=red%20blue&tag=a&tag=b#reviews',
    base: '',
  },
  { label: 'Кириллица', input: 'https://пример.рф/котики?q=рыжий кот', base: '' },
  { label: 'Относительный', input: '../img/cat.png?v=2', base: 'https://example.com/blog/post/index.html' },
  { label: 'Без схемы', input: 'example.com/path', base: '' },
  { label: 'Эта страница', input: location.href, base: '' },
]

const input = shallowRef(presets[0]!.input)
const base = shallowRef('')

const result = computed(() => parseUrl(input.value, base.value))

function applyPreset(preset: Preset) {
  input.value = preset.input
  base.value = preset.base
}
</script>

<template>
  <div class="lab-experiment">
    <p class="text-body-medium">
      Тот же разбор, что делает браузер, когда ты жмёшь Enter: встроенный <code class="lab-mono">URL</code> API. Вводи что
      угодно — части обновятся сразу.
    </p>

    <div class="lab-row">
      <v-chip v-for="preset in presets" :key="preset.label" size="small" variant="outlined" @click="applyPreset(preset)">
        {{ preset.label }}
      </v-chip>
    </div>

    <v-text-field
      v-model="input"
      label="URL"
      variant="outlined"
      hide-details
      autocomplete="off"
      spellcheck="false"
      autocapitalize="off"
      class="url-lab__input"
    />
    <v-text-field
      v-model="base"
      label="Базовый URL (необязательно)"
      variant="outlined"
      density="compact"
      hide-details
      autocomplete="off"
      spellcheck="false"
      autocapitalize="off"
      clearable
      class="url-lab__input"
    />

    <v-alert v-if="!result.ok" type="warning" variant="tonal" :icon="mdiAlertCircleOutline" aria-live="polite">
      {{ result.message }}
    </v-alert>

    <template v-else>
      <div class="url-lab__href">
        <div class="text-label-medium text-medium-emphasis">Нормализованный адрес (href)</div>
        <div class="lab-mono">{{ result.href }}</div>
      </div>

      <dl class="url-lab__parts">
        <div v-for="part in result.parts" :key="part.key" class="url-lab__part">
          <dt class="text-label-large">{{ part.label }} <span class="lab-mono text-medium-emphasis">.{{ part.key }}</span></dt>
          <dd class="lab-mono url-lab__value" :class="{ 'text-medium-emphasis': !part.value }">{{ part.value || '(пусто)' }}</dd>
          <dd class="text-body-small text-medium-emphasis">{{ part.hint }}</dd>
        </div>
      </dl>

      <div class="url-lab__origin">
        <span class="text-label-large">Origin</span>
        <span class="lab-mono">{{ result.origin }}</span>
        <span class="text-body-small text-medium-emphasis">схема + хост + порт. По нему браузер решает, «свой» сайт или чужой (CORS, cookies, storage).</span>
      </div>

      <template v-if="result.params.length">
        <h3 class="lab-experiment__subtitle text-title-medium">Параметры query (уже раскодированы)</h3>
        <v-table density="compact" class="url-lab__table">
          <thead>
            <tr>
              <th scope="col">Ключ</th>
              <th scope="col">Значение</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(param, index) in result.params" :key="index">
              <td class="lab-mono">{{ param.key }}</td>
              <td class="lab-mono">{{ param.value || '(пусто)' }}</td>
            </tr>
          </tbody>
        </v-table>
      </template>

      <ul v-if="result.notes.length" class="lab-experiment__list text-body-medium">
        <li v-for="note in result.notes" :key="note">{{ note }}</li>
      </ul>
    </template>

    <NoteBlock label="Что заметить" :icon="mdiEyeOutline" color="secondary">
      <div class="lab-note">
        <p>
          Фрагмент после # никогда не уходит на сервер. Порт по умолчанию браузер не показывает. А кириллический домен
          на самом деле живёт в DNS как xn--….
        </p>
        <div class="lab-row">
          <StationLink id="url" />
          <StationLink id="dns" />
        </div>
      </div>
    </NoteBlock>
  </div>
</template>

<style scoped>
.url-lab__input :deep(input) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.9rem;
}

.url-lab__href,
.url-lab__origin {
  display: grid;
  gap: 2px;
  padding: 10px 12px;
  border-radius: 12px;
  background: color-mix(in srgb, rgb(var(--v-theme-primary)) 10%, transparent);
}

.url-lab__parts {
  margin: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 8px;
}

.url-lab__part {
  min-width: 0;
  padding: 8px 12px;
  border-radius: 12px;
  background: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 5%, transparent);
}

.url-lab__part dt {
  font-weight: 600;
}

.url-lab__part dd {
  margin: 0;
}

.url-lab__value {
  font-weight: 600;
  font-size: 0.95rem;
}

.url-lab__table {
  background: transparent;
}

.url-lab__table td {
  overflow-wrap: anywhere;
}
</style>
