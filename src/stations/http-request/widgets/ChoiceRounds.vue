<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef } from 'vue'
import { mdiArrowRight, mdiCheck, mdiClose, mdiRestart } from '@mdi/js'
import RichText from '@/components/RichText.vue'
import { shuffled, type ChoiceRound } from './raw'

const props = withDefaults(
  defineProps<{
    rounds: ChoiceRound[]
    /** rounds per game; the first game plays the first N in the given order */
    perGame?: number
    /** render options in monospace (header names, status codes) */
    mono?: boolean
  }>(),
  { perGame: 8, mono: false },
)

const order = shallowRef<number[]>(firstOrder())
const position = shallowRef(0)
const picked = shallowRef<number | null>(null)
const score = shallowRef(0)
const nextButton = useTemplateRef<{ $el: HTMLElement }>('nextButton')

const finished = computed(() => position.value >= order.value.length)
const round = computed(() => {
  const index = order.value[position.value]
  return index === undefined ? undefined : props.rounds[index]
})
const answered = computed(() => picked.value !== null)

function firstOrder(): number[] {
  return props.rounds.slice(0, props.perGame).map((_, index) => index)
}

function optionState(index: number): 'correct' | 'wrong' | 'idle' {
  if (!answered.value || !round.value) return 'idle'
  if (index === round.value.correct) return 'correct'
  if (index === picked.value) return 'wrong'
  return 'idle'
}

async function pick(index: number) {
  if (answered.value || !round.value) return
  picked.value = index
  if (index === round.value.correct) score.value += 1
  await nextTick()
  nextButton.value?.$el.focus()
}

function next() {
  picked.value = null
  position.value += 1
}

function restart() {
  order.value = shuffled(props.rounds.map((_, index) => index)).slice(0, props.perGame)
  position.value = 0
  picked.value = null
  score.value = 0
}
</script>

<template>
  <div class="choice-rounds">
    <div class="choice-rounds__meta text-label-large text-medium-emphasis">
      <span>Раунд {{ Math.min(position + 1, order.length) }} из {{ order.length }}</span>
      <span>Очки: {{ score }}</span>
    </div>

    <template v-if="!finished && round">
      <div class="choice-rounds__prompt">
        <RichText class="text-title-medium" :text="round.prompt" />
      </div>

      <div class="choice-rounds__options" role="group" aria-label="Варианты">
        <v-btn
          v-for="(option, index) in round.options"
          :key="`${position}-${index}`"
          class="choice-rounds__option"
          :class="{ 'choice-rounds__option--mono': props.mono }"
          :color="optionState(index) === 'correct' ? 'success' : optionState(index) === 'wrong' ? 'error' : undefined"
          :variant="optionState(index) === 'idle' ? 'outlined' : 'tonal'"
          :prepend-icon="optionState(index) === 'correct' ? mdiCheck : optionState(index) === 'wrong' ? mdiClose : undefined"
          :aria-disabled="answered"
          size="large"
          @click="pick(index)"
        >
          {{ option }}
        </v-btn>
      </div>

      <div v-if="answered" class="choice-rounds__feedback" aria-live="polite">
        <div class="choice-rounds__verdict text-label-large">
          <v-chip :color="picked === round.correct ? 'success' : 'error'" size="small" variant="flat">
            {{ picked === round.correct ? 'Верно' : 'Мимо' }}
          </v-chip>
          <v-chip v-if="round.badge" size="small" variant="tonal">{{ round.badge }}</v-chip>
        </div>
        <RichText class="text-body-medium" :text="round.explain" />
        <v-btn ref="nextButton" color="primary" class="mt-3" :append-icon="mdiArrowRight" @click="next">
          {{ position + 1 >= order.length ? 'Итог' : 'Следующий' }}
        </v-btn>
      </div>
    </template>

    <div v-else class="choice-rounds__done">
      <p class="text-headline-small font-weight-bold">{{ score }} из {{ order.length }}</p>
      <p class="text-body-medium text-medium-emphasis">
        {{ score === order.length ? 'Чисто. Можно идти дальше.' : 'Сыграй ещё раз — раунды перемешаются.' }}
      </p>
      <v-btn variant="tonal" :prepend-icon="mdiRestart" @click="restart">Ещё раз</v-btn>
    </div>
  </div>
</template>

<style scoped>
.choice-rounds {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.choice-rounds__meta {
  display: flex;
  justify-content: space-between;
  font-variant-numeric: tabular-nums;
}

.choice-rounds__prompt {
  padding: 14px 16px;
  border-radius: 12px;
  background: rgb(var(--v-theme-surface-light));
}

.choice-rounds__options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.choice-rounds__option {
  height: auto !important;
  min-height: 48px;
  padding-block: 8px;
  white-space: normal;
}

.choice-rounds__option :deep(.v-btn__content) {
  white-space: normal;
  text-align: center;
}

.choice-rounds__option--mono :deep(.v-btn__content) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.875rem;
}

.choice-rounds__feedback {
  padding: 12px 16px;
  border-radius: 12px;
  background: rgb(var(--v-theme-surface-light));
}

.choice-rounds__verdict {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 6px;
}

.choice-rounds__done {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  padding: 16px;
  border-radius: 12px;
  background: rgb(var(--v-theme-surface-light));
}

.choice-rounds__done p {
  margin: 0;
}
</style>
