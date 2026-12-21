<script setup lang="ts">
import { mdiConsoleLine, mdiLightbulbOnOutline } from '@mdi/js'
import NoteBlock from '@/components/NoteBlock.vue'
import RichText from '@/components/RichText.vue'
import type { TextStep } from '@/types'

const props = defineProps<{ step: TextStep }>()
</script>

<template>
  <div class="step-text">
    <RichText class="text-body-large" :text="props.step.body" />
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
</style>
