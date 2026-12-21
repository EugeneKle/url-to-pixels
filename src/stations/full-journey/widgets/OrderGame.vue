<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef } from 'vue'
import { mdiCheck, mdiClose, mdiRestart } from '@mdi/js'
import {
  clearSlot,
  emptySlots,
  gradeOrder,
  journeyEvents,
  placeInFirstGap,
  shuffledEvents,
  visibleSlotCount,
} from './orderGame'

const shuffled = shuffledEvents()
const slots = shallowRef(emptySlots())
const root = useTemplateRef<HTMLElement>('root')

const byId = new Map(journeyEvents.map((event) => [event.id, event]))
const pool = computed(() => shuffled.filter((event) => !slots.value.includes(event.id)))
const visibleSlots = computed(() => slots.value.slice(0, visibleSlotCount(slots.value)))
const nextGap = computed(() => slots.value.indexOf(null))
const complete = computed(() => nextGap.value === -1)
const grades = computed(() => (complete.value ? gradeOrder(slots.value) : []))
const correctCount = computed(() => grades.value.filter(Boolean).length)
const solved = computed(() => complete.value && correctCount.value === journeyEvents.length)
const started = computed(() => slots.value.some((value) => value !== null))

async function focusButton(selector: string, index: number) {
  await nextTick()
  const buttons = root.value?.querySelectorAll<HTMLButtonElement>(selector)
  if (!buttons || buttons.length === 0) return
  buttons[Math.min(index, buttons.length - 1)]?.focus()
}

function place(id: string, poolIndex: number) {
  slots.value = placeInFirstGap(slots.value, id)
  if (pool.value.length > 0) focusButton('[data-pool]', poolIndex)
  else focusButton('[data-slot]', 0)
}

function unplace(index: number) {
  if (solved.value) return
  slots.value = clearSlot(slots.value, index)
  focusButton('[data-pool]', 0)
}

function reset() {
  slots.value = emptySlots()
  focusButton('[data-pool]', 0)
}
</script>

<template>
  <div ref="root" class="order-game">
    <ol class="order-game__slots" aria-label="Твой порядок">
      <li v-for="(id, index) in visibleSlots" :key="index">
        <button
          v-if="id"
          type="button"
          data-slot
          class="order-game__item order-game__item--placed"
          :class="{
            'order-game__item--right': complete && grades[index],
            'order-game__item--wrong': complete && !grades[index],
          }"
          :aria-label="`${index + 1}. ${byId.get(id)?.text}${complete ? (grades[index] ? ', на месте' : ', не на месте') : ''}. Убрать`"
          :disabled="solved"
          @click="unplace(index)"
        >
          <span class="order-game__number">{{ index + 1 }}</span>
          <span class="order-game__text">{{ byId.get(id)?.text }}</span>
          <v-icon v-if="complete" :icon="grades[index] ? mdiCheck : mdiClose" size="18" />
        </button>
        <div
          v-else
          class="order-game__placeholder text-body-medium text-medium-emphasis"
          :class="{ 'order-game__placeholder--next': index === nextGap }"
        >
          {{ index + 1 }}. {{ index === nextGap ? 'что здесь?' : '…' }}
        </div>
      </li>
    </ol>

    <div v-if="pool.length" class="order-game__pool" role="group" aria-label="События">
      <button
        v-for="(event, poolIndex) in pool"
        :key="event.id"
        type="button"
        data-pool
        class="order-game__item"
        @click="place(event.id, poolIndex)"
      >
        <span class="order-game__text">{{ event.text }}</span>
      </button>
    </div>

    <div class="order-game__footer" aria-live="polite">
      <p v-if="solved" class="order-game__result order-game__result--win text-body-medium">
        Весь путь собран верно: от URL до пикселей.
      </p>
      <p v-else-if="complete" class="order-game__result text-body-medium">
        На месте {{ correctCount }} из {{ journeyEvents.length }}. Нажми на красные — они вернутся вниз, остальные останутся на местах.
      </p>
      <v-btn
        v-if="started"
        variant="text"
        size="small"
        :prepend-icon="mdiRestart"
        @click="reset"
      >
        Заново
      </v-btn>
    </div>
  </div>
</template>

<style scoped>
.order-game {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.order-game__slots {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.order-game__placeholder {
  min-height: 44px;
  padding: 10px 12px;
  border: 2px dashed color-mix(in srgb, rgb(var(--v-theme-on-surface)) 25%, transparent);
  border-radius: 10px;
}

.order-game__placeholder--next {
  border-color: rgb(var(--v-theme-phase-finale));
  color: rgb(var(--v-theme-on-surface));
}

.order-game__pool {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 12px;
  border-top: 1px solid color-mix(in srgb, rgb(var(--v-theme-on-surface)) 12%, transparent);
}

.order-game__item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 44px;
  padding: 8px 12px;
  border: 1px solid color-mix(in srgb, rgb(var(--v-theme-on-surface)) 25%, transparent);
  border-radius: 10px;
  color: inherit;
  font: inherit;
  text-align: start;
  background: rgb(var(--v-theme-surface-light));
  cursor: pointer;
}

.order-game__item:hover:not(:disabled) {
  border-color: rgb(var(--v-theme-phase-finale));
}

.order-game__item:disabled {
  cursor: default;
}

.order-game__item--placed {
  border-color: color-mix(in srgb, rgb(var(--v-theme-phase-finale)) 60%, transparent);
  background: color-mix(in srgb, rgb(var(--v-theme-phase-finale)) 12%, transparent);
}

.order-game__item--right {
  border-color: rgb(var(--v-theme-success));
  background: color-mix(in srgb, rgb(var(--v-theme-success)) 14%, transparent);
  color: rgb(var(--v-theme-on-surface));
}

.order-game__item--wrong {
  border-color: rgb(var(--v-theme-error));
  background: color-mix(in srgb, rgb(var(--v-theme-error)) 14%, transparent);
}

.order-game__number {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  font-size: 13px;
  font-weight: 700;
  background: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 12%, transparent);
}

.order-game__text {
  flex: 1;
  font-size: 15px;
  line-height: 1.3;
}

.order-game__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.order-game__result {
  margin: 0;
}

.order-game__result--win {
  color: rgb(var(--v-theme-success));
  font-weight: 600;
}
</style>
