<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef } from 'vue'
import { mdiGestureTap } from '@mdi/js'
import RichText from '@/components/RichText.vue'
import type { RawLine } from './raw'

const props = withDefaults(
  defineProps<{
    lines: RawLine[]
    /** accessible name of the line list */
    label?: string
  }>(),
  { label: 'Строки сообщения' },
)

const selected = shallowRef<number | null>(null)
const list = useTemplateRef<HTMLElement>('list')

const current = computed(() => (selected.value === null ? undefined : props.lines[selected.value]))

function select(index: number) {
  selected.value = index
}

async function move(index: number, delta: number) {
  const target = Math.min(Math.max(index + delta, 0), props.lines.length - 1)
  selected.value = target
  await nextTick()
  list.value?.querySelectorAll<HTMLButtonElement>('button')[target]?.focus()
}
</script>

<template>
  <div class="raw-message">
    <div ref="list" class="raw-message__lines" role="group" :aria-label="props.label">
      <button
        v-for="(line, index) in props.lines"
        :key="index"
        type="button"
        class="raw-message__line"
        :class="{ 'raw-message__line--active': selected === index, 'raw-message__line--blank': line.text === '' }"
        :aria-pressed="selected === index"
        @click="select(index)"
        @keydown.down.prevent="move(index, 1)"
        @keydown.up.prevent="move(index, -1)"
      >
        {{ line.text === '' ? '↵ пустая строка' : line.text }}
      </button>
    </div>
    <div class="raw-message__explain" aria-live="polite">
      <RichText v-if="current" class="text-body-medium" :text="current.explain" />
      <p v-else class="raw-message__hint text-body-medium text-medium-emphasis">
        <v-icon :icon="mdiGestureTap" size="18" />
        Нажми на любую строку, чтобы узнать, зачем она.
      </p>
    </div>
  </div>
</template>

<style scoped>
.raw-message {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.raw-message__lines {
  display: flex;
  flex-direction: column;
  padding: 8px 0;
  border-radius: 12px;
  background: rgb(var(--v-theme-background));
  border: 1px solid color-mix(in srgb, rgb(var(--v-theme-on-surface)) 12%, transparent);
}

.raw-message__line {
  display: block;
  width: 100%;
  padding: 3px 12px;
  border: 0;
  border-left: 3px solid transparent;
  background: none;
  color: inherit;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.8125rem;
  line-height: 1.5;
  text-align: start;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  cursor: pointer;
}

.raw-message__line:hover {
  background: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 6%, transparent);
}

.raw-message__line--active {
  border-left-color: rgb(var(--v-theme-primary));
  background: color-mix(in srgb, rgb(var(--v-theme-primary)) 14%, transparent);
}

.raw-message__line--blank {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  font-style: italic;
}

.raw-message__explain {
  min-height: 64px;
  padding: 12px 16px;
  border-radius: 12px;
  background: rgb(var(--v-theme-surface-light));
}

.raw-message__hint {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
}
</style>
