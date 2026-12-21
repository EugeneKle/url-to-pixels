<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { mdiCheck, mdiClose, mdiEyeOutline } from '@mdi/js'
import NoteBlock from '@/components/NoteBlock.vue'
import RichText from '@/components/RichText.vue'
import type { QuizRecord } from '@/composables/useProgress'
import type { QuizStep } from '@/types'

const props = defineProps<{
  step: QuizStep
  record?: QuizRecord
}>()

const emit = defineEmits<{
  answer: [correct: boolean]
  reveal: []
}>()

const wrongPicks = shallowRef<ReadonlySet<number>>(new Set())
const outcome = shallowRef<'correct' | 'revealed' | null>(null)

const solved = computed(() => outcome.value !== null || props.record?.solved === true)
const lastPickWrong = computed(() => !solved.value && wrongPicks.value.size > 0)

const feedbackLabel = computed(() => {
  if (outcome.value === 'correct') return wrongPicks.value.size === 0 ? 'Верно, с первой попытки!' : 'Верно!'
  return 'Правильный ответ'
})

type OptionState = 'correct' | 'wrong' | 'idle'

function optionState(index: number): OptionState {
  if (solved.value && index === props.step.correct) return 'correct'
  if (wrongPicks.value.has(index)) return 'wrong'
  return 'idle'
}

function pick(index: number) {
  if (solved.value || wrongPicks.value.has(index)) return
  const correct = index === props.step.correct
  emit('answer', correct)
  if (correct) outcome.value = 'correct'
  else wrongPicks.value = new Set([...wrongPicks.value, index])
}

function reveal() {
  outcome.value = 'revealed'
  emit('reveal')
}
</script>

<template>
  <div class="step-quiz">
    <RichText class="text-body-large font-weight-medium" :text="props.step.question" />

    <div class="step-quiz__options" role="group" aria-label="Варианты ответа">
      <v-btn
        v-for="(option, index) in props.step.options"
        :key="index"
        class="step-quiz__option"
        :class="`step-quiz__option--${optionState(index)}`"
        :color="optionState(index) === 'correct' ? 'success' : optionState(index) === 'wrong' ? 'error' : 'surface-light'"
        :variant="optionState(index) === 'idle' ? 'flat' : 'tonal'"
        :disabled="solved ? optionState(index) !== 'correct' : optionState(index) === 'wrong'"
        :aria-pressed="optionState(index) !== 'idle'"
        rounded="lg"
        height="auto"
        size="large"
        block
        @click="pick(index)"
      >
        <span class="step-quiz__option-content">
          <span class="step-quiz__marker" aria-hidden="true">
            <v-icon v-if="optionState(index) === 'correct'" :icon="mdiCheck" size="20" />
            <v-icon v-else-if="optionState(index) === 'wrong'" :icon="mdiClose" size="20" />
            <template v-else>{{ String.fromCharCode(65 + index) }}</template>
          </span>
          <RichText class="step-quiz__option-text" :text="option" inline plain-terms />
          <span v-if="optionState(index) === 'wrong'" class="visually-hidden">— неверно</span>
          <span v-if="optionState(index) === 'correct'" class="visually-hidden">— правильный ответ</span>
        </span>
      </v-btn>
    </div>

    <div aria-live="polite">
      <div v-if="lastPickWrong" class="step-quiz__retry">
        <span class="text-body-medium">Не совсем. Попробуй другой вариант.</span>
        <v-btn variant="text" size="small" :prepend-icon="mdiEyeOutline" @click="reveal">Показать ответ</v-btn>
      </div>

      <NoteBlock v-if="solved" :label="feedbackLabel" :icon="mdiCheck" color="success">
        <RichText :text="props.step.explain" />
      </NoteBlock>
    </div>
  </div>
</template>

<style scoped>
.step-quiz {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.step-quiz__options {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.step-quiz__option {
  min-height: 56px;
  padding: 12px 16px;
  justify-content: flex-start;
  text-align: start;
}

.step-quiz__option :deep(.v-btn__content) {
  white-space: normal;
  width: 100%;
  justify-content: flex-start;
}

.step-quiz__option-content {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  font-size: 1rem;
  line-height: 1.35;
}

.step-quiz__marker {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: color-mix(in srgb, currentColor 12%, transparent);
  font-weight: 700;
  font-size: 0.875rem;
}

.step-quiz__option--wrong.v-btn--disabled {
  opacity: 0.7;
}

.step-quiz__option--correct :deep(.v-btn__overlay) {
  opacity: 0;
}

.step-quiz__retry {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;
}
</style>
