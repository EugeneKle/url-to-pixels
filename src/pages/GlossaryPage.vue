<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { mdiBookAlphabet, mdiChevronDown, mdiChevronUp, mdiMagnify, mdiMapMarkerOutline } from '@mdi/js'
import type { GlossaryTerm } from '@/glossary'
import { allTerms, getStation } from '@/stations'

const route = useRoute()

const query = shallowRef('')
const expanded = shallowRef<ReadonlySet<string>>(new Set())
const highlighted = shallowRef<string | null>(null)
let highlightTimer: ReturnType<typeof setTimeout> | undefined

const normalizedQuery = computed(() => query.value.trim().toLocaleLowerCase('ru'))

const filtered = computed(() => {
  const needle = normalizedQuery.value
  if (!needle) return allTerms
  return allTerms.filter((term) =>
    [term.term, term.short, term.more ?? ''].some((text) => text.toLocaleLowerCase('ru').includes(needle)),
  )
})

const sections = computed(() => {
  const result: { letter: string; terms: GlossaryTerm[] }[] = []
  for (const term of filtered.value) {
    const letter = term.term.charAt(0).toLocaleUpperCase('ru')
    const last = result[result.length - 1]
    if (last?.letter === letter) last.terms.push(term)
    else result.push({ letter, terms: [term] })
  }
  return result
})

function toggle(id: string) {
  const next = new Set(expanded.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  expanded.value = next
}

function stationTitle(id: string): string {
  return getStation(id)?.title ?? id
}

async function focusTerm(id: string) {
  if (!allTerms.some((term) => term.id === id)) return
  query.value = ''
  expanded.value = new Set([...expanded.value, id])
  await nextTick()
  const element = document.getElementById(`term-${id}`)
  if (!element) return
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  element.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' })
  element.focus({ preventScroll: true })
  highlighted.value = id
  clearTimeout(highlightTimer)
  highlightTimer = setTimeout(() => (highlighted.value = null), 2500)
}

function focusFromRoute() {
  const term = route.query.term
  if (typeof term === 'string' && term) focusTerm(term)
}

watch(() => route.query.term, focusFromRoute)
onMounted(focusFromRoute)

onBeforeUnmount(() => clearTimeout(highlightTimer))
</script>

<template>
  <div class="app-content">
    <h1 class="text-headline-medium font-weight-bold mb-4">Словарь</h1>

    <v-empty-state
      v-if="allTerms.length === 0"
      :icon="mdiBookAlphabet"
      headline="Словарь пока пуст"
      text="Термины появятся здесь, как только будут готовы станции. Загляните позже!"
    />

    <template v-else>
      <v-text-field
        v-model="query"
        class="mb-4"
        label="Найти термин"
        :prepend-inner-icon="mdiMagnify"
        variant="solo-filled"
        flat
        clearable
        hide-details
        autocomplete="off"
      />

      <p class="text-body-small text-medium-emphasis mb-4" aria-live="polite">
        {{ normalizedQuery ? `Найдено: ${filtered.length}` : `Всего терминов: ${allTerms.length}` }}
      </p>

      <v-empty-state
        v-if="filtered.length === 0"
        :icon="mdiMagnify"
        headline="Ничего не нашлось"
        text="Попробуйте другое слово или часть слова."
      />

      <section v-for="section in sections" :key="section.letter" class="glossary-section">
        <h2 class="glossary-section__letter text-title-large">{{ section.letter }}</h2>
        <v-card
          v-for="term in section.terms"
          :id="`term-${term.id}`"
          :key="term.id"
          class="glossary-term mb-3"
          :class="{ 'glossary-term--highlighted': highlighted === term.id }"
          tabindex="-1"
          flat
        >
          <v-card-item>
            <v-card-title class="glossary-term__title">{{ term.term }}</v-card-title>
          </v-card-item>
          <v-card-text>
            <p class="text-body-large">{{ term.short }}</p>
            <v-expand-transition>
              <p v-if="term.more && expanded.has(term.id)" class="text-body-medium text-medium-emphasis mt-2">
                {{ term.more }}
              </p>
            </v-expand-transition>
            <div class="glossary-term__actions">
              <v-btn
                v-if="term.more"
                size="small"
                variant="text"
                :append-icon="expanded.has(term.id) ? mdiChevronUp : mdiChevronDown"
                :aria-expanded="expanded.has(term.id)"
                @click="toggle(term.id)"
              >
                {{ expanded.has(term.id) ? 'Свернуть' : 'Подробнее' }}
              </v-btn>
              <v-btn size="small" variant="tonal" :prepend-icon="mdiMapMarkerOutline" :to="`/station/${term.stationId}`">
                {{ stationTitle(term.stationId) }}
              </v-btn>
            </div>
          </v-card-text>
        </v-card>
      </section>
    </template>
  </div>
</template>

<style scoped>
.glossary-section__letter {
  margin: 16px 0 8px;
  color: rgb(var(--v-theme-primary));
  font-weight: 700;
}

.glossary-term {
  background: rgb(var(--v-theme-surface));
  transition: box-shadow 300ms ease;
  scroll-margin-top: 80px;
}

.glossary-term__title {
  white-space: normal;
  font-weight: 700;
}

.glossary-term p {
  margin: 0;
}

.glossary-term__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.glossary-term--highlighted {
  box-shadow: 0 0 0 3px rgb(var(--v-theme-primary));
}

@media (prefers-reduced-motion: reduce) {
  .glossary-term {
    transition: none;
  }
}
</style>
