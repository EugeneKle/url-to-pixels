<script setup lang="ts">
import { computed, onMounted, shallowRef } from 'vue'
import { mdiEyeOutline, mdiRefresh } from '@mdi/js'
import NoteBlock from '@/components/NoteBlock.vue'
import StationLink from '@/lab/StationLink.vue'
import { formatBytes, formatMs } from '@/lab/format'
import { initiatorLabel, resourceObservations, sortResources, toResourceRow, type ResourceRow, type ResourceSort } from '@/lab/resources'
import { cacheStatusColors, cacheStatusLabels } from '@/lab/timing'

const PREVIEW_COUNT = 12

const supported = typeof performance !== 'undefined' && typeof performance.getEntriesByType === 'function'
const rows = shallowRef<ResourceRow[]>([])
const sort = shallowRef<ResourceSort>('start')
const showAll = shallowRef(false)

function read() {
  if (!supported) return
  const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
  rows.value = entries.map(toResourceRow)
}

onMounted(read)

const sorted = computed(() => sortResources(rows.value, sort.value))
const visible = computed(() => (showAll.value ? sorted.value : sorted.value.slice(0, PREVIEW_COUNT)))
const observations = computed(() => resourceObservations(rows.value))
const timelineEnd = computed(() => Math.max(1, ...rows.value.map((row) => row.start + row.duration)))

function barStyle(row: ResourceRow) {
  return {
    left: `${(row.start / timelineEnd.value) * 100}%`,
    width: `${(row.duration / timelineEnd.value) * 100}%`,
  }
}

function sizeText(row: ResourceRow): string {
  if (row.cache === 'hidden') return 'размер скрыт'
  if (row.decoded === 0 && row.transfer === 0) return '—'
  return `${formatBytes(row.transfer)} → ${formatBytes(row.decoded)}`
}
</script>

<template>
  <div class="lab-experiment">
    <v-alert v-if="!supported" type="info" variant="tonal">
      Этот браузер не отдаёт Resource Timing API. Попробуй свежий Chrome, Firefox или Safari.
    </v-alert>

    <template v-else>
      <p class="text-body-medium">
        Каждый файл, который скачала эта страница: скрипты, стили, иконки. Полоска — когда запрос начался и сколько
        длился, от открытия страницы.
      </p>

      <v-empty-state
        v-if="rows.length === 0"
        headline="Пока пусто"
        text="Браузер ещё не записал ни одного ресурса. Нажми «Обновить» чуть позже."
      />

      <template v-else>
        <ul class="resources-observations">
          <li v-for="item in observations" :key="item.id" class="text-body-medium" :style="{ '--dot': `var(--v-theme-${item.color})` }">
            {{ item.text }}
          </li>
        </ul>

        <div class="lab-row">
          <span class="text-label-large">Сортировать:</span>
          <v-btn-toggle v-model="sort" mandatory density="compact" variant="outlined" divided color="primary">
            <v-btn value="start" size="small">по времени</v-btn>
            <v-btn value="duration" size="small">по длительности</v-btn>
            <v-btn value="size" size="small">по размеру</v-btn>
          </v-btn-toggle>
          <v-btn size="small" variant="text" :prepend-icon="mdiRefresh" @click="read">Обновить</v-btn>
        </div>

        <ol class="resources-list" aria-label="Загруженные ресурсы">
          <li v-for="row in visible" :key="row.key" class="resources-list__item">
            <div class="resources-list__head">
              <span class="resources-list__name lab-mono" :title="row.url">{{ row.name }}</span>
              <span class="resources-list__duration text-body-medium">{{ formatMs(row.duration) }}</span>
            </div>
            <div class="resources-list__track" aria-hidden="true">
              <span class="resources-list__bar" :style="barStyle(row)" />
            </div>
            <div class="resources-list__meta">
              <v-chip size="x-small" variant="tonal">{{ initiatorLabel(row.initiator) }}</v-chip>
              <v-chip v-if="row.protocol" size="x-small" variant="tonal" color="phase-network">{{ row.protocol }}</v-chip>
              <v-chip size="x-small" variant="tonal" :color="cacheStatusColors[row.cache]">{{ cacheStatusLabels[row.cache] }}</v-chip>
              <v-chip v-if="row.newConnection" size="x-small" variant="tonal" color="phase-transport">новое соединение</v-chip>
              <span class="text-body-small text-medium-emphasis">{{ sizeText(row) }}</span>
            </div>
          </li>
        </ol>

        <v-btn v-if="sorted.length > PREVIEW_COUNT" variant="tonal" @click="showAll = !showAll">
          {{ showAll ? 'Свернуть' : `Показать все (${sorted.length})` }}
        </v-btn>

        <p class="text-body-small text-medium-emphasis">
          Размер «А → Б»: сколько пришло по сети (с заголовками) → сколько после распаковки. «Из кэша» — по сети 0 байт.
        </p>
      </template>

      <NoteBlock label="Что заметить" :icon="mdiEyeOutline" color="secondary">
        <div class="lab-note">
          <p>
            Посмотри на протокол: по h2 и h3 все файлы едут по одному соединению параллельно. А после обычной
            перезагрузки многие файлы придут из кэша.
          </p>
          <div class="lab-row">
            <StationLink id="http-versions" />
            <StationLink id="caching-cookies" />
            <StationLink id="rendering" />
          </div>
        </div>
      </NoteBlock>
    </template>
  </div>
</template>

<style scoped>
.resources-observations {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 6px;
}

.resources-observations li {
  position: relative;
  padding-left: 18px;
}

.resources-observations li::before {
  content: '';
  position: absolute;
  left: 2px;
  top: 0.55em;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgb(var(--dot));
}

.resources-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 4px;
}

.resources-list__item {
  display: grid;
  gap: 4px;
  padding: 8px 0;
  border-bottom: 1px solid color-mix(in srgb, rgb(var(--v-theme-on-surface)) 10%, transparent);
}

.resources-list__head {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.resources-list__name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.resources-list__duration {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.resources-list__track {
  position: relative;
  height: 8px;
  border-radius: 4px;
  background: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 7%, transparent);
}

.resources-list__bar {
  position: absolute;
  top: 0;
  bottom: 0;
  min-width: 3px;
  border-radius: 4px;
  background: rgb(var(--v-theme-phase-http));
}

.resources-list__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
</style>
