<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { mdiArrowRight, mdiCheck, mdiClose, mdiRestart } from '@mdi/js'
import RichText from '@/components/RichText.vue'
import { checkAnswers, isComplete, methods, properties, type Answers, type MethodProperty } from './methods'

const position = shallowRef(0)
const answers = shallowRef<Answers>({})
const checked = shallowRef(false)
const score = shallowRef(0)

const facts = computed(() => methods[position.value])
const finished = computed(() => position.value >= methods.length)
const result = computed(() => (facts.value && checked.value ? checkAnswers(facts.value, answers.value) : undefined))
const maxScore = methods.length * properties.length

function setAnswer(id: MethodProperty, value: boolean) {
  if (checked.value) return
  answers.value = { ...answers.value, [id]: value }
}

function check() {
  if (!facts.value || !isComplete(answers.value)) return
  checked.value = true
  score.value += Object.values(checkAnswers(facts.value, answers.value)).filter(Boolean).length
}

function next() {
  position.value += 1
  answers.value = {}
  checked.value = false
}

function restart() {
  position.value = 0
  answers.value = {}
  checked.value = false
  score.value = 0
}

function yesNo(value: boolean): string {
  return value ? 'да' : 'нет'
}
</script>

<template>
  <div class="methods">
    <div class="methods__meta text-label-large text-medium-emphasis">
      <span>Метод {{ Math.min(position + 1, methods.length) }} из {{ methods.length }}</span>
      <span>Очки: {{ score }} / {{ maxScore }}</span>
    </div>

    <template v-if="!finished && facts">
      <div class="methods__card">
        <span class="methods__name">{{ facts.method }}</span>
      </div>

      <div v-for="property in properties" :key="property.id" class="methods__row">
        <div class="methods__question">
          <span class="text-title-small">{{ property.question }}</span>
          <span class="text-body-small text-medium-emphasis">{{ property.hint }}</span>
        </div>
        <div class="methods__choices" role="group" :aria-label="property.question">
          <v-btn
            v-for="value in [true, false]"
            :key="String(value)"
            :variant="answers[property.id] === value ? 'flat' : 'outlined'"
            :color="answers[property.id] === value ? (result ? (result[property.id] ? 'success' : 'error') : 'primary') : undefined"
            :aria-pressed="answers[property.id] === value"
            :aria-disabled="checked"
            @click="setAnswer(property.id, value)"
          >
            {{ value ? 'Да' : 'Нет' }}
          </v-btn>
        </div>
        <div v-if="result" class="methods__why text-body-medium">
          <v-icon
            :icon="result[property.id] ? mdiCheck : mdiClose"
            :color="result[property.id] ? 'success' : 'error'"
            size="18"
          />
          <span>
            <strong>{{ yesNo(facts[property.id]) }}.</strong>{{ ' ' }}
            <RichText :text="facts.why[property.id]" inline />
          </span>
        </div>
      </div>

      <v-btn v-if="!checked" color="primary" :disabled="!isComplete(answers)" @click="check">Проверить</v-btn>
      <v-btn v-else color="primary" :append-icon="mdiArrowRight" @click="next">
        {{ position + 1 >= methods.length ? 'Итог' : 'Следующий метод' }}
      </v-btn>
    </template>

    <div v-else class="methods__done">
      <p class="text-title-large font-weight-bold">{{ score }} из {{ maxScore }}</p>
      <v-table density="compact" class="methods__table">
        <thead>
          <tr>
            <th>Метод</th>
            <th>Безопасный</th>
            <th>Идемпотентный</th>
            <th>Тело</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in methods" :key="item.method">
            <td class="methods__mono">{{ item.method }}</td>
            <td>{{ yesNo(item.safe) }}</td>
            <td>{{ yesNo(item.idempotent) }}</td>
            <td>{{ yesNo(item.body) }}</td>
          </tr>
        </tbody>
      </v-table>
      <v-btn variant="tonal" :prepend-icon="mdiRestart" @click="restart">Ещё раз</v-btn>
    </div>
  </div>
</template>

<style scoped>
.methods {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.methods__meta {
  display: flex;
  justify-content: space-between;
  font-variant-numeric: tabular-nums;
}

.methods__card {
  display: flex;
  justify-content: center;
  padding: 16px;
  border-radius: 12px;
  background: color-mix(in srgb, rgb(var(--v-theme-phase-http)) 16%, transparent);
}

.methods__name {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 2rem;
  font-weight: 700;
  color: rgb(var(--v-theme-phase-http));
}

.methods__row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 6px 12px;
  padding-bottom: 10px;
  border-bottom: 1px solid color-mix(in srgb, rgb(var(--v-theme-on-surface)) 10%, transparent);
}

.methods__question {
  display: flex;
  flex-direction: column;
}

.methods__choices {
  display: flex;
  gap: 6px;
}

.methods__why {
  grid-column: 1 / -1;
  display: flex;
  align-items: flex-start;
  gap: 6px;
}

.methods__done {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
}

.methods__done p {
  margin: 0;
}

.methods__table {
  width: 100%;
  background: transparent;
}

.methods__mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-weight: 700;
}
</style>
