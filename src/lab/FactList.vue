<script setup lang="ts">
import type { Fact } from '@/lab/types'

const props = defineProps<{
  facts: Fact[]
}>()
</script>

<template>
  <dl class="fact-list">
    <div v-for="fact in props.facts" :key="fact.label" class="fact-list__item">
      <dt class="text-label-medium text-medium-emphasis">{{ fact.label }}</dt>
      <dd
        class="fact-list__value text-body-large"
        :class="{ 'fact-list__value--mono': fact.mono }"
        :style="fact.color ? { color: `rgb(var(--v-theme-${fact.color}))` } : undefined"
      >
        {{ fact.value || '—' }}
      </dd>
      <dd v-if="fact.hint" class="fact-list__hint text-body-small text-medium-emphasis">{{ fact.hint }}</dd>
    </div>
  </dl>
</template>

<style scoped>
.fact-list {
  margin: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 8px;
}

.fact-list__item {
  min-width: 0;
  padding: 8px 12px;
  border-radius: 12px;
  background: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 5%, transparent);
}

.fact-list__value,
.fact-list__hint {
  margin: 0;
}

.fact-list__value {
  font-weight: 600;
  overflow-wrap: anywhere;
  font-variant-numeric: tabular-nums;
}

.fact-list__value--mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.95rem;
}
</style>
