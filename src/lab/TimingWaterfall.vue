<script setup lang="ts">
import { computed } from 'vue'
import { formatMs } from '@/lab/format'
import type { WaterfallRow } from '@/lab/timing'

const props = defineProps<{
  rows: WaterfallRow[]
  /** caption for assistive tech */
  label: string
}>()

const total = computed(() => Math.max(1, ...props.rows.map((row) => row.end)))

function barStyle(row: WaterfallRow) {
  const left = (row.start / total.value) * 100
  const width = ((row.end - row.start) / total.value) * 100
  return {
    left: `${left}%`,
    width: `${width}%`,
    '--bar-color': `var(--v-theme-${row.color})`,
  }
}
</script>

<template>
  <ol class="waterfall" :aria-label="props.label">
    <li v-for="row in props.rows" :key="row.id" class="waterfall__row">
      <div class="waterfall__label">
        <span class="text-body-medium font-weight-medium">{{ row.label }}</span>
        <span v-if="row.hint" class="text-body-small text-medium-emphasis">{{ row.hint }}</span>
      </div>
      <div class="waterfall__track" aria-hidden="true">
        <span
          class="waterfall__bar"
          :class="{ 'waterfall__bar--zero': row.end - row.start <= 0 }"
          :style="barStyle(row)"
        />
      </div>
      <span class="waterfall__value text-body-medium" :class="{ 'text-medium-emphasis': row.end - row.start <= 0 }">
        {{ formatMs(row.end - row.start) }}
      </span>
    </li>
  </ol>
</template>

<style scoped>
.waterfall {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 10px;
}

.waterfall__row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-areas:
    'label value'
    'track track';
  column-gap: 12px;
  row-gap: 4px;
  align-items: end;
}

@media (min-width: 640px) {
  .waterfall__row {
    grid-template-columns: 220px minmax(0, 1fr) 72px;
    grid-template-areas: 'label track value';
    align-items: center;
  }
}

.waterfall__label {
  grid-area: label;
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.25;
}

.waterfall__track {
  grid-area: track;
  position: relative;
  height: 14px;
  border-radius: 7px;
  background: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 7%, transparent);
}

.waterfall__bar {
  position: absolute;
  top: 0;
  bottom: 0;
  min-width: 4px;
  border-radius: 7px;
  background: rgb(var(--bar-color));
}

.waterfall__bar--zero {
  width: 4px !important;
  background: color-mix(in srgb, rgb(var(--bar-color)) 45%, transparent);
}

.waterfall__value {
  grid-area: value;
  text-align: right;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
</style>
