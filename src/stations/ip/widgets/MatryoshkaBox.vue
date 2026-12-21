<script setup lang="ts">
import type { Layer } from './layers'

const props = defineProps<{
  /** outer → inner */
  layers: Layer[]
  selected: string
  payload: string
}>()
</script>

<template>
  <div
    v-if="props.layers[0]"
    class="box"
    :class="{ 'box--selected': props.layers[0].id === props.selected }"
    :style="{ '--box-color': `var(--v-theme-${props.layers[0].color})` }"
  >
    <div class="box__head text-label-medium">{{ props.layers[0].head }}</div>
    <MatryoshkaBox v-if="props.layers.length > 1" :layers="props.layers.slice(1)" :selected="props.selected" :payload="props.payload" />
    <pre v-else class="box__payload text-body-small">{{ props.payload }}</pre>
  </div>
</template>

<style scoped>
.box {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  padding: 6px 8px 8px;
  border: 2px solid rgb(var(--box-color));
  border-radius: 12px;
  background: color-mix(in srgb, rgb(var(--box-color)) 8%, transparent);
  transition: box-shadow 200ms ease;
}

.box--selected {
  box-shadow: 0 0 0 3px color-mix(in srgb, rgb(var(--box-color)) 45%, transparent);
}

.box__head {
  font-weight: 600;
  color: rgb(var(--box-color));
  overflow-wrap: anywhere;
}

.box__payload {
  margin: 0;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

@media (prefers-reduced-motion: reduce) {
  .box {
    transition: none;
  }
}
</style>
