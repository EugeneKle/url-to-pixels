<script setup lang="ts">
import { onBeforeUnmount, shallowRef, useTemplateRef } from 'vue'
import { mdiCheck, mdiContentCopy } from '@mdi/js'

const props = defineProps<{
  command: string
  /** small caption above the command, e.g. 'Windows' */
  caption?: string
}>()

const state = shallowRef<'idle' | 'copied' | 'selected'>('idle')
const codeElement = useTemplateRef<HTMLElement>('code')
let resetTimer: ReturnType<typeof setTimeout> | undefined

function selectText() {
  const element = codeElement.value
  const selection = window.getSelection()
  if (!element || !selection) return
  const range = document.createRange()
  range.selectNodeContents(element)
  selection.removeAllRanges()
  selection.addRange(range)
}

async function copy() {
  try {
    if (!navigator.clipboard) throw new Error('no clipboard')
    await navigator.clipboard.writeText(props.command)
    state.value = 'copied'
  } catch {
    // clipboard needs a secure context and permission; selecting lets the user press Ctrl+C
    selectText()
    state.value = 'selected'
  }
  clearTimeout(resetTimer)
  resetTimer = setTimeout(() => (state.value = 'idle'), 2000)
}

onBeforeUnmount(() => clearTimeout(resetTimer))
</script>

<template>
  <div class="copy-command">
    <div v-if="props.caption" class="copy-command__caption text-label-medium text-medium-emphasis">{{ props.caption }}</div>
    <div class="copy-command__box">
      <code ref="code" class="copy-command__code">{{ props.command }}</code>
      <v-btn
        class="copy-command__btn"
        :icon="state === 'copied' ? mdiCheck : mdiContentCopy"
        :color="state === 'copied' ? 'success' : undefined"
        size="small"
        variant="text"
        :aria-label="`Скопировать: ${props.command}`"
        :title="state === 'copied' ? 'Скопировано' : 'Скопировать'"
        @click="copy"
      />
    </div>
    <span class="visually-hidden" aria-live="polite">
      {{ state === 'copied' ? 'Скопировано' : state === 'selected' ? 'Текст выделен, нажми Ctrl+C' : '' }}
    </span>
    <div v-if="state === 'selected'" class="text-body-small text-medium-emphasis mt-1">Текст выделен — нажми Ctrl+C (⌘C).</div>
  </div>
</template>

<style scoped>
.copy-command__caption {
  margin-bottom: 2px;
}

.copy-command__box {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  border-radius: 10px;
  padding: 6px 4px 6px 12px;
  background: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 8%, transparent);
}

.copy-command__code {
  flex: 1;
  min-width: 0;
  padding-top: 6px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.875rem;
  line-height: 1.45;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

@media print {
  .copy-command__btn {
    display: none;
  }
}
</style>
