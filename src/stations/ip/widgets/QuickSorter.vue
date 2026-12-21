<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { mdiArrowRight, mdiCheckCircle, mdiCloseCircle, mdiRestart } from '@mdi/js'
import RichText from '@/components/RichText.vue'
import { countCorrect, type SorterCategory, type SorterItem } from './sorter'

const props = defineProps<{
  categories: SorterCategory[]
  items: SorterItem[]
}>()

const position = shallowRef(0)
const picks = shallowRef<ReadonlyMap<string, string>>(new Map())

const current = computed(() => props.items[position.value])
const currentPick = computed(() => (current.value ? picks.value.get(current.value.id) : undefined))
const pickedRight = computed(() => currentPick.value !== undefined && currentPick.value === current.value?.answer)
const isLastItem = computed(() => position.value === props.items.length - 1)
const score = computed(() => countCorrect(props.items, picks.value))

function categoryLabel(id: string): string {
  return props.categories.find((category) => category.id === id)?.label ?? id
}

function itemsOf(categoryId: string): SorterItem[] {
  return props.items.filter((item) => item.answer === categoryId)
}

function variantOf(categoryId: string): 'flat' | 'tonal' | 'outlined' {
  if (currentPick.value === undefined) return 'outlined'
  if (categoryId === current.value?.answer) return 'flat'
  return categoryId === currentPick.value ? 'tonal' : 'outlined'
}

function colorOf(category: SorterCategory): string | undefined {
  if (currentPick.value === undefined) return category.color
  if (category.id === current.value?.answer) return 'success'
  return category.id === currentPick.value ? 'error' : undefined
}

function pick(categoryId: string) {
  const item = current.value
  if (!item || currentPick.value !== undefined) return
  picks.value = new Map(picks.value).set(item.id, categoryId)
}

function next() {
  position.value += 1
}

function restart() {
  position.value = 0
  picks.value = new Map()
}
</script>

<template>
  <div class="sorter">
    <template v-if="current">
      <div class="sorter__card">
        <span class="sorter__counter text-label-medium text-medium-emphasis">{{ position + 1 }} / {{ props.items.length }}</span>
        <RichText class="sorter__item text-title-large" :text="current.label" inline />
      </div>

      <div class="sorter__choices" role="group" aria-label="Куда отнести">
        <v-btn
          v-for="category in props.categories"
          :key="category.id"
          size="large"
          :color="colorOf(category)"
          :variant="variantOf(category.id)"
          :aria-pressed="currentPick === category.id"
          @click="pick(category.id)"
        >
          {{ category.label }}
        </v-btn>
      </div>

      <div aria-live="polite">
        <div v-if="currentPick !== undefined" class="sorter__feedback" :class="pickedRight ? 'sorter__feedback--right' : 'sorter__feedback--wrong'">
          <div class="sorter__verdict text-label-large">
            <v-icon :icon="pickedRight ? mdiCheckCircle : mdiCloseCircle" size="20" />
            {{ pickedRight ? 'Верно' : `Нет — «${categoryLabel(current.answer)}»` }}
          </div>
          <RichText class="text-body-medium" :text="current.explain" />
          <v-btn class="sorter__next" color="primary" :append-icon="mdiArrowRight" @click="next">
            {{ isLastItem ? 'Итог' : 'Следующий' }}
          </v-btn>
        </div>
      </div>
    </template>

    <template v-else>
      <p class="sorter__score text-title-medium">
        Верно {{ score }} из {{ props.items.length }}
      </p>
      <div class="sorter__columns">
        <section v-for="category in props.categories" :key="category.id" class="sorter__column">
          <h3 class="sorter__column-title text-label-large">{{ category.label }}</h3>
          <ul class="sorter__list">
            <li v-for="item in itemsOf(category.id)" :key="item.id" class="sorter__list-item text-body-medium">
              <v-icon
                :icon="picks.get(item.id) === item.answer ? mdiCheckCircle : mdiCloseCircle"
                :color="picks.get(item.id) === item.answer ? 'success' : 'error'"
                size="18"
                :aria-label="picks.get(item.id) === item.answer ? 'угадано' : 'ошибка'"
              />
              <RichText :text="item.label" inline />
            </li>
          </ul>
        </section>
      </div>
      <v-btn class="sorter__next" variant="tonal" :prepend-icon="mdiRestart" @click="restart">Ещё раз</v-btn>
    </template>
  </div>
</template>

<style scoped>
.sorter {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.sorter__card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 24px 16px;
  border-radius: 16px;
  background: rgb(var(--v-theme-surface-light));
  text-align: center;
}

.sorter__counter {
  font-variant-numeric: tabular-nums;
}

.sorter__item {
  overflow-wrap: anywhere;
}

.sorter__choices {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 10px;
}

.sorter__feedback {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 16px;
  border-radius: 12px;
  border-left: 4px solid rgb(var(--sorter-color));
  background: color-mix(in srgb, rgb(var(--sorter-color)) 12%, transparent);
}

.sorter__feedback--right {
  --sorter-color: var(--v-theme-success);
}

.sorter__feedback--wrong {
  --sorter-color: var(--v-theme-error);
}

.sorter__verdict {
  display: flex;
  align-items: center;
  gap: 6px;
  color: rgb(var(--sorter-color));
  font-weight: 600;
}

.sorter__next {
  align-self: flex-start;
}

.sorter__score {
  margin: 0;
}

.sorter__columns {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
}

.sorter__column {
  padding: 12px 16px;
  border-radius: 12px;
  background: rgb(var(--v-theme-surface-light));
}

.sorter__column-title {
  margin: 0 0 8px;
}

.sorter__list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sorter__list-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
</style>
