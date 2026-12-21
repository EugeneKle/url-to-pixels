<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { mdiAlertCircleOutline, mdiCheck, mdiClose, mdiEqual, mdiNotEqualVariant } from '@mdi/js'
import NoteBlock from '@/components/NoteBlock.vue'
import { compareOrigins, type OriginPart } from '../dissect'

const presets = [
  { label: 'Другой путь', a: 'https://shop.com/cart', b: 'https://shop.com/profile?tab=orders' },
  { label: 'http и https', a: 'https://shop.com/', b: 'http://shop.com/' },
  { label: 'Поддомен', a: 'https://shop.com/', b: 'https://api.shop.com/orders' },
  { label: 'Другой порт', a: 'https://shop.com/', b: 'https://shop.com:8443/' },
  { label: 'Явный :443', a: 'https://shop.com/', b: 'https://shop.com:443/#top' },
]

const PART_NAMES: Record<OriginPart, string> = { scheme: 'схема', host: 'хост', port: 'порт' }

const first = presets[0]!
const a = shallowRef(first.a)
const b = shallowRef(first.b)

const comparison = computed(() => compareOrigins(a.value, b.value))

const verdict = computed(() => {
  const value = comparison.value
  if (!value.ok) return ''
  if (value.same) return 'Путь, query и fragment в origin не входят — им можно отличаться сколько угодно.'
  const differs = value.rows.filter((row) => !row.same).map((row) => PART_NAMES[row.part])
  return `Отличается: ${differs.join(', ')}. Для браузера это два разных «сайта»: свой localStorage, а fetch между ними — только через CORS.`
})

function applyPreset(preset: (typeof presets)[number]) {
  a.value = preset.a
  b.value = preset.b
}

function isActive(preset: (typeof presets)[number]) {
  return a.value === preset.a && b.value === preset.b
}
</script>

<template>
  <div class="origins">
    <div class="origins__presets" role="group" aria-label="Примеры пар адресов">
      <v-chip
        v-for="preset in presets"
        :key="preset.label"
        size="small"
        :variant="isActive(preset) ? 'flat' : 'outlined'"
        :color="isActive(preset) ? 'primary' : undefined"
        @click="applyPreset(preset)"
      >
        {{ preset.label }}
      </v-chip>
    </div>

    <div class="origins__inputs">
      <v-text-field
        v-model="a"
        class="origins__input"
        label="Адрес A"
        variant="outlined"
        density="comfortable"
        hide-details
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
      />
      <v-text-field
        v-model="b"
        class="origins__input"
        label="Адрес B"
        variant="outlined"
        density="comfortable"
        hide-details
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
      />
    </div>

    <div aria-live="polite">
      <NoteBlock v-if="!comparison.ok" label="Не получается сравнить" :icon="mdiAlertCircleOutline" color="warning">
        {{ comparison.reason }}
      </NoteBlock>

      <div v-else class="origins__result">
        <table class="origins__table">
          <thead>
            <tr>
              <th scope="col"><span class="visually-hidden">Часть</span></th>
              <th scope="col">A</th>
              <th scope="col">B</th>
              <th scope="col"><span class="visually-hidden">Совпадает</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in comparison.rows" :key="row.part" :class="{ 'origins__row--diff': !row.same }">
              <th scope="row" class="text-label-large">{{ PART_NAMES[row.part] }}</th>
              <td><code>{{ row.a }}</code></td>
              <td><code>{{ row.b }}</code></td>
              <td class="origins__mark">
                <v-icon
                  :icon="row.same ? mdiCheck : mdiClose"
                  :color="row.same ? 'success' : 'error'"
                  size="20"
                  :aria-label="row.same ? 'совпадает' : 'отличается'"
                />
              </td>
            </tr>
          </tbody>
        </table>

        <NoteBlock
          :label="comparison.same ? 'Один origin' : 'Разные origin'"
          :icon="comparison.same ? mdiEqual : mdiNotEqualVariant"
          :color="comparison.same ? 'success' : 'error'"
        >
          <p class="origins__verdict">{{ verdict }}</p>
          <p class="origins__full text-body-small text-medium-emphasis">
            <code>{{ comparison.originA }}</code>
            <template v-if="!comparison.same"> и <code>{{ comparison.originB }}</code></template>
          </p>
        </NoteBlock>
      </div>
    </div>
  </div>
</template>

<style scoped>
.origins {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.origins p {
  margin: 0;
}

.origins__presets {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.origins__inputs {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.origins__input :deep(input),
.origins code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  overflow-wrap: anywhere;
}

.origins__result {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.origins__table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
}

.origins__table th,
.origins__table td {
  padding: 8px 6px;
  text-align: start;
  vertical-align: top;
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.origins__table thead th {
  padding-top: 0;
  font-weight: 600;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.origins__table th:first-child {
  width: 64px;
}

.origins__table th:last-child,
.origins__mark {
  width: 36px;
  text-align: center;
}

.origins__row--diff td,
.origins__row--diff th {
  background: color-mix(in srgb, rgb(var(--v-theme-error)) 10%, transparent);
}

.origins__full {
  margin-top: 6px !important;
}
</style>
