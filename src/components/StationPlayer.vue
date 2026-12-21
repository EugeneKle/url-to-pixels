<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { mdiArrowLeft, mdiArrowRight, mdiCheck, mdiChevronLeft } from '@mdi/js'
import RichText from '@/components/RichText.vue'
import StationFinish from '@/components/StationFinish.vue'
import StepProgress from '@/components/StepProgress.vue'
import StepQuiz from '@/components/StepQuiz.vue'
import StepText from '@/components/StepText.vue'
import { useProgress } from '@/composables/useProgress'
import { phases } from '@/phases'
import { nextStation, stations } from '@/stations'
import type { Station } from '@/types'

const props = defineProps<{ station: Station }>()

const route = useRoute()
const router = useRouter()
const progress = useProgress()

const direction = shallowRef<'forward' | 'back'>('forward')

const steps = computed(() => props.station.steps)
const total = computed(() => steps.value.length)
const phase = computed(() => phases[props.station.phase])
const lessonNumber = computed(() => stations.findIndex((item) => item.id === props.station.id) + 1)
const next = computed(() => nextStation(props.station.id))

const isOwnRoute = computed(() => route.name === 'station' && route.params.id === props.station.id)

function parseStep(value: unknown): number | null {
  if (value === 'done') return total.value
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null
  const number = Number(value)
  return number >= 1 && number <= total.value ? number - 1 : null
}

function stepParam(index: number): string {
  return index >= total.value ? 'done' : String(index + 1)
}

function defaultIndex(): number {
  const state = progress.stationProgress(props.station.id)
  const last = progress.lastPosition.value
  if (last?.stationId === props.station.id) {
    const index = steps.value.findIndex((step) => step.id === last.stepId)
    // a finished station reopened from the map starts over instead of on its last step
    if (index !== -1 && !(state.completed && index === total.value - 1)) return index
  }
  if (state.completed) return 0
  const firstUnvisited = steps.value.findIndex((step) => !state.visited.includes(step.id))
  return Math.max(firstUnvisited, 0)
}

const index = computed(() => parseStep(route.query.step) ?? defaultIndex())
const isFinish = computed(() => index.value >= total.value)
const step = computed(() => steps.value[index.value])
const isLastStep = computed(() => index.value === total.value - 1)

const visitedIndexes = computed<ReadonlySet<number>>(() => {
  const visited = progress.stationProgress(props.station.id).visited
  const result = new Set<number>()
  steps.value.forEach((item, itemIndex) => {
    if (visited.includes(item.id)) result.add(itemIndex)
  })
  return result
})

const quizRecord = computed(() =>
  step.value?.kind === 'quiz' ? progress.quizRecord(props.station.id, step.value.id) : undefined,
)

const canAdvance = computed(() => step.value?.kind !== 'quiz' || quizRecord.value?.solved === true)

const stepKey = computed(() => (isFinish.value ? 'finish' : (step.value?.id ?? 'empty')))

watch(
  () => route.query.step,
  (value) => {
    if (isOwnRoute.value && parseStep(value) === null) {
      router.replace({ query: { ...route.query, step: stepParam(defaultIndex()) } })
    }
  },
  { immediate: true },
)

watch(
  index,
  (value, previous) => {
    if (!isOwnRoute.value) return
    if (previous !== undefined) direction.value = value >= previous ? 'forward' : 'back'
    const current = steps.value[value]
    if (current) progress.visitStep(props.station.id, current.id)
    else progress.completeStation(props.station.id)
  },
  { immediate: true },
)

function goTo(target: number) {
  if (target < 0 || target > total.value || target === index.value) return
  router.push({ query: { ...route.query, step: stepParam(target) } })
}

function goNext() {
  if (isFinish.value || !canAdvance.value) return
  goTo(index.value + 1)
}

function goBack() {
  goTo(index.value - 1)
}

function onAnswer(correct: boolean) {
  if (step.value) progress.answerQuiz(props.station.id, step.value.id, correct)
}

function onReveal() {
  if (step.value) progress.revealQuiz(props.station.id, step.value.id)
}

function focusStepTitle(element: Element) {
  element.querySelector<HTMLElement>('[data-step-title]')?.focus({ preventScroll: true })
}

function onKeydown(event: KeyboardEvent) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const target = event.target instanceof Element ? event.target : null
  if (target?.closest('input, textarea, select, [contenteditable], [data-widget], .v-overlay')) return
  if (event.key === 'ArrowRight') {
    event.preventDefault()
    goNext()
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault()
    goBack()
  } else if (event.key === 'Enter') {
    if (target?.closest('button, a, [role="button"], [role="link"], summary')) return
    event.preventDefault()
    goNext()
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="station-player app-content">
    <header class="station-player__header">
      <div class="station-player__toolbar">
        <v-btn :prepend-icon="mdiChevronLeft" variant="text" to="/">К урокам</v-btn>
        <v-chip size="small" variant="tonal" :color="phase.color">{{ phase.title }}</v-chip>
        <v-chip v-if="!props.station.ready" size="small" variant="tonal">скоро</v-chip>
        <span class="station-player__counter text-label-large text-medium-emphasis">
          <template v-if="isFinish">
            <v-icon :icon="mdiCheck" size="16" /> готово
          </template>
          <template v-else>шаг {{ index + 1 }} из {{ total }}</template>
        </span>
      </div>
      <h1 class="station-player__title text-title-large">Урок {{ lessonNumber }}. {{ props.station.title }}</h1>
      <StepProgress
        :titles="steps.map((item) => item.title)"
        :current="index"
        :visited="visitedIndexes"
        :color="phase.color"
        @jump="goTo"
      />
    </header>

    <Transition :name="`step-${direction}`" mode="out-in" @after-enter="focusStepTitle">
      <div :key="stepKey" class="station-player__stage">
        <StationFinish
          v-if="isFinish"
          :station="props.station"
          :score="progress.quizScore(props.station.id)"
          :next="next"
        />
        <v-card v-else-if="step" class="step-card" flat>
          <div class="step-card__kind text-label-large">
            <v-icon :icon="props.station.icon" size="20" />
            {{ step.kind === 'quiz' ? 'Проверь себя' : step.kind === 'widget' ? 'Практика' : 'Разбор' }}
          </div>
          <h2 class="step-card__title text-headline-small" data-step-title tabindex="-1">{{ step.title }}</h2>
          <StepText v-if="step.kind === 'text'" :step="step" />
          <div v-else-if="step.kind === 'widget'" class="step-card__widget">
            <RichText v-if="step.intro" class="text-body-large" :text="step.intro" />
            <div data-widget>
              <component :is="step.component" v-bind="step.props ?? {}" />
            </div>
          </div>
          <StepQuiz
            v-else
            :key="step.id"
            :step="step"
            :record="quizRecord"
            @answer="onAnswer"
            @reveal="onReveal"
          />
        </v-card>
      </div>
    </Transition>

    <footer v-if="!isFinish" class="station-player__nav">
      <p v-if="!canAdvance" class="station-player__hint text-body-small text-medium-emphasis">
        Ответь на вопрос, чтобы идти дальше
      </p>
      <div class="station-player__buttons">
        <v-btn
          size="x-large"
          variant="tonal"
          :disabled="index === 0"
          :prepend-icon="mdiArrowLeft"
          class="station-player__back"
          @click="goBack"
        >
          Назад
        </v-btn>
        <v-btn
          size="x-large"
          color="primary"
          variant="flat"
          :disabled="!canAdvance"
          :append-icon="isLastStep ? mdiCheck : mdiArrowRight"
          class="station-player__next"
          @click="goNext"
        >
          {{ isLastStep ? 'Завершить' : 'Дальше' }}
        </v-btn>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.station-player {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: calc(100dvh - var(--v-layout-top, 0px) - var(--v-layout-bottom, 0px));
  padding-bottom: 0;
}

.station-player__toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: -12px;
}

.station-player__counter {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
  font-variant-numeric: tabular-nums;
}

.station-player__title {
  margin: 4px 0 8px;
  font-weight: 700;
}

.station-player__stage {
  flex: 1;
}

.step-card {
  padding: clamp(20px, 3vw, 32px);
  background: rgb(var(--v-theme-surface));
  overflow: visible;
}

.step-card__kind {
  display: flex;
  gap: 8px;
  align-items: center;
  font-weight: 600;
  color: rgb(var(--v-theme-primary));
}

.step-card__title {
  margin: 8px 0 20px;
  font-size: clamp(1.4rem, 3vw, 1.875rem);
  line-height: 1.18;
  letter-spacing: -0.025em;
  text-wrap: balance;
  font-weight: 700;
  outline: none;
}

.step-card__widget {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.station-player__nav {
  position: sticky;
  bottom: var(--v-layout-bottom, 0px);
  z-index: 2;
  margin-inline: -16px;
  padding: 16px 16px calc(16px + env(safe-area-inset-bottom));
  background: linear-gradient(to top, rgb(var(--v-theme-background)) 75%, transparent);
}

.station-player__hint {
  margin: 0 0 6px;
  text-align: center;
}

.station-player__buttons {
  display: flex;
  gap: 10px;
}

.station-player__next {
  flex: 1;
}

@media (max-width: 599px) {
  .step-card {
    padding: 16px;
  }

  .station-player__back {
    min-width: 0;
    padding-inline: 14px;
  }
}

.step-forward-enter-active,
.step-forward-leave-active,
.step-back-enter-active,
.step-back-leave-active {
  transition:
    opacity 160ms ease,
    transform 160ms ease;
}

.step-forward-enter-from,
.step-back-leave-to {
  opacity: 0;
  transform: translateX(24px);
}

.step-forward-leave-to,
.step-back-enter-from {
  opacity: 0;
  transform: translateX(-24px);
}

@media (prefers-reduced-motion: reduce) {
  .step-forward-enter-active,
  .step-forward-leave-active,
  .step-back-enter-active,
  .step-back-leave-active {
    transition: none;
  }

  .step-forward-enter-from,
  .step-forward-leave-to,
  .step-back-enter-from,
  .step-back-leave-to {
    transform: none;
  }
}
</style>
