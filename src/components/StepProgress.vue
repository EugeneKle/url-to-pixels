<script setup lang="ts">
const props = defineProps<{
  titles: string[]
  /** index of the current step; equals titles.length on the finish screen */
  current: number
  visited: ReadonlySet<number>
  /** theme color name */
  color: string
}>()

const emit = defineEmits<{ jump: [index: number] }>()
</script>

<template>
  <nav class="step-progress" aria-label="Шаги станции" :style="{ '--segment-color': `var(--v-theme-${props.color})` }">
    <ol class="step-progress__list">
      <li v-for="(title, index) in props.titles" :key="index" class="step-progress__item">
        <button
          type="button"
          class="step-progress__segment"
          :class="{
            'step-progress__segment--visited': props.visited.has(index),
            'step-progress__segment--current': index === props.current,
          }"
          :disabled="!props.visited.has(index) || index === props.current"
          :aria-current="index === props.current ? 'step' : undefined"
          :aria-label="`Шаг ${index + 1}: ${title}`"
          :title="title"
          @click="emit('jump', index)"
        >
          <span class="step-progress__bar" />
        </button>
      </li>
    </ol>
  </nav>
</template>

<style scoped>
.step-progress__list {
  display: flex;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.step-progress__item {
  flex: 1;
  min-width: 0;
}

.step-progress__segment {
  display: flex;
  align-items: center;
  width: 100%;
  height: 24px;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
}

.step-progress__segment:disabled {
  cursor: default;
}

.step-progress__bar {
  width: 100%;
  height: 6px;
  border-radius: 3px;
  background: rgb(var(--v-theme-surface-light));
  transition: background-color 200ms ease, height 200ms ease;
}

.step-progress__segment--visited .step-progress__bar {
  background: color-mix(in srgb, rgb(var(--segment-color)) 55%, transparent);
}

.step-progress__segment--current .step-progress__bar {
  height: 10px;
  background: rgb(var(--segment-color));
}

.step-progress__segment:not(:disabled):hover .step-progress__bar {
  background: rgb(var(--segment-color));
}

@media (prefers-reduced-motion: reduce) {
  .step-progress__bar {
    transition: none;
  }
}
</style>
