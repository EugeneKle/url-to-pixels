<script setup lang="ts">
import { mdiConsoleLine, mdiLightbulbOnOutline } from '@mdi/js'
import NoteBlock from '@/components/NoteBlock.vue'
import RichText from '@/components/RichText.vue'
import type { TextStep } from '@/types'

const props = defineProps<{ step: TextStep }>()
</script>

<template>
  <div class="step-text">
    <RichText class="step-text__body text-body-large" :text="props.step.body" />
    <details v-if="props.step.selfCheck" class="step-text__check">
      <summary>{{ props.step.selfCheck.question }}</summary>
      <RichText :text="props.step.selfCheck.answer" />
    </details>
    <NoteBlock v-if="props.step.analogy" label="Аналогия" :icon="mdiLightbulbOnOutline" color="tertiary">
      <RichText :text="props.step.analogy" />
    </NoteBlock>
    <NoteBlock v-if="props.step.devtools" label="Где это увидеть" :icon="mdiConsoleLine" color="info">
      <RichText :text="props.step.devtools" />
    </NoteBlock>
  </div>
</template>

<style scoped>
.step-text {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.step-text__body {
  line-height: 1.6;
}

.step-text__check {
  background: color-mix(in srgb, rgb(var(--v-theme-primary)) 9%, transparent);
  padding-inline: 16px;
  border-radius: 18px;
}

.step-text__check[open] {
  padding-bottom: 16px;
}

.step-text__check summary {
  cursor: pointer;
  color: rgb(var(--v-theme-primary));
  font-weight: 600;
  padding-block: 14px;
}
</style>
