<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { mdiChevronRight } from '@mdi/js'
import RichText from '@/components/RichText.vue'
import { applyChange, changes, initialBox, stages, type ChangeId, type ChangeResult } from './pipeline'

const box = shallowRef(initialBox)
const result = shallowRef<ChangeResult | null>(null)
const runId = shallowRef(0)

function run(change: ChangeId) {
  const next = applyChange(box.value, change)
  box.value = next.box
  result.value = next
  runId.value += 1
}

const boxStyle = computed(() => ({
  width: `${box.value.wide ? 150 : 100}px`,
  background: `rgb(var(--v-theme-${box.value.colored ? 'secondary' : 'phase-render'}))`,
  transform: box.value.moved ? 'translateX(48px)' : 'none',
  opacity: box.value.faded ? 0.35 : 1,
}))

const summary = computed(() => {
  const current = result.value
  if (!current) return 'Конвейер ждёт изменений.'
  const ran = stages.filter((stage) => current.runs[stage.id] > 0).map((stage) => stage.label)
  return `Работают: ${ran.join(', ')}. Стоимость: ${current.cost.label}.`
})
</script>

<template>
  <div class="pipeline-toy">
    <div class="pipeline-toy__buttons" role="group" aria-label="Что поменять у коробки">
      <v-btn v-for="change in changes" :key="change.id" variant="outlined" size="small" @click="run(change.id)">
        {{ change.label }}
      </v-btn>
    </div>

    <div class="pipeline-toy__stage" aria-hidden="true">
      <div class="pipeline-toy__box text-label-medium" :style="boxStyle">box</div>
      <div class="pipeline-toy__neighbour text-label-medium">сосед</div>
    </div>

    <ol class="pipeline-toy__pipeline" aria-label="Этапы конвейера">
      <li v-for="(stage, stageIndex) in stages" :key="`${stage.id}-${runId}`" class="pipeline-toy__item">
        <span
          class="pipeline-toy__step text-label-medium"
          :class="{
            'pipeline-toy__step--on': result && result.runs[stage.id] > 0,
            'pipeline-toy__step--off': result && result.runs[stage.id] === 0,
          }"
        >
          {{ stage.label }}
          <span v-if="result && result.runs[stage.id] > 1" class="pipeline-toy__times">×{{ result.runs[stage.id] }}</span>
          <span v-if="result && result.runs[stage.id] === 0" class="visually-hidden">пропущен</span>
        </span>
        <v-icon
          v-if="stageIndex < stages.length - 1"
          class="pipeline-toy__arrow"
          :icon="mdiChevronRight"
          size="18"
          aria-hidden="true"
        />
      </li>
    </ol>

    <div class="pipeline-toy__result" aria-live="polite">
      <template v-if="result">
        <div class="pipeline-toy__result-head">
          <pre class="pipeline-toy__code"><code>{{ result.code }}</code></pre>
          <v-chip size="small" variant="tonal" :color="result.cost.color">{{ result.cost.label }}</v-chip>
        </div>
        <RichText class="text-body-medium" :text="result.text" />
        <span class="visually-hidden">{{ summary }}</span>
      </template>
      <p v-else class="text-body-medium text-medium-emphasis">Нажми любую кнопку сверху.</p>
    </div>

    <p class="pipeline-toy__fine text-body-small text-medium-emphasis">
      Упрощение: transform и opacity так дёшевы, когда у элемента свой слой. Браузер выносит его сам на время CSS-анимации, или подскажи ему will-change.
    </p>
  </div>
</template>

<style scoped>
.pipeline-toy {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.pipeline-toy__buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.pipeline-toy__stage {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 84px;
  padding: 0 14px;
  border-radius: 12px;
  overflow: hidden;
  background: rgb(var(--v-theme-surface-light));
}

.pipeline-toy__box {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  height: 52px;
  border-radius: 10px;
  color: rgb(var(--v-theme-on-primary));
  font-weight: 700;
  transition:
    width 300ms ease,
    background 300ms ease,
    transform 300ms ease,
    opacity 300ms ease;
}

.pipeline-toy__neighbour {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 72px;
  height: 52px;
  border: 2px dashed color-mix(in srgb, rgb(var(--v-theme-on-surface)) 40%, transparent);
  border-radius: 10px;
  transition: transform 300ms ease;
}

.pipeline-toy__pipeline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.pipeline-toy__item {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}

.pipeline-toy__step {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 8px;
  border-radius: 10px;
  border: 1px solid color-mix(in srgb, rgb(var(--v-theme-on-surface)) 20%, transparent);
}

.pipeline-toy__step--on {
  border-color: rgb(var(--v-theme-phase-render));
  background: rgb(var(--v-theme-phase-render));
  color: rgb(var(--v-theme-on-primary));
  animation: pipeline-toy-flash 450ms ease;
}

.pipeline-toy__step--off {
  opacity: 0.45;
  text-decoration: line-through;
}

.pipeline-toy__times {
  font-weight: 800;
}

.pipeline-toy__arrow {
  opacity: 0.5;
}

.pipeline-toy__result {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 7em;
  padding: 10px 12px;
  border-radius: 12px;
  background: color-mix(in srgb, rgb(var(--v-theme-phase-render)) 10%, transparent);
}

.pipeline-toy__result p {
  margin: 0;
}

.pipeline-toy__result-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.pipeline-toy__code {
  margin: 0;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.pipeline-toy__fine {
  margin: 0;
}

@keyframes pipeline-toy-flash {
  from {
    transform: scale(1.12);
  }
}

@media (prefers-reduced-motion: reduce) {
  .pipeline-toy__box,
  .pipeline-toy__neighbour {
    transition: none;
  }

  .pipeline-toy__step--on {
    animation: none;
  }
}
</style>
