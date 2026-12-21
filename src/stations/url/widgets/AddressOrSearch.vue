<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef } from 'vue'
import { mdiArrowRight, mdiCheck, mdiClose, mdiMagnify, mdiRestart, mdiWeb } from '@mdi/js'
import NoteBlock from '@/components/NoteBlock.vue'
import RichText from '@/components/RichText.vue'

type Verdict = 'url' | 'search'

interface Round {
  input: string
  answer: Verdict
  why: string
}

const rounds: Round[] = [
  { input: 'example.com', answer: 'url', why: 'Есть точка и известная зона `.com` — похоже на домен. Браузер допишет `https://` и пойдёт туда.' },
  { input: 'как работает dns', answer: 'search', why: 'Пробелы: в имени сайта их не бывает. Это фраза — значит, в поисковик.' },
  { input: 'localhost:5173', answer: 'url', why: '`localhost` плюс порт — браузер знает это имя. Так открывается твой `vite`.' },
  { input: 'котики', answer: 'search', why: 'Одно слово без точки и схемы — скорее всего, запрос. Chrome может ещё в фоне проверить, нет ли в локальной сети компьютера с таким именем.' },
  { input: '192.168.0.1', answer: 'url', why: 'Четыре числа через точку — [[ip-address|IP-адрес]]. Его даже не нужно искать в DNS.' },
  { input: 'https://котики', answer: 'url', why: 'Схема `https://` — прямой приказ: это адрес. Браузер попробует его открыть, даже если такого сайта нет.' },
  { input: 'my-blog.dev', answer: 'url', why: '`.dev` — настоящая зона. Вся она в списке [[hsts|HSTS]]: такие сайты открываются только по HTTPS.' },
]

const VERDICT_TEXT: Record<Verdict, string> = { url: 'Откроет адрес', search: 'Отправит в поиск' }

const index = shallowRef(0)
const picked = shallowRef<Verdict | null>(null)
const score = shallowRef(0)
const nextButton = useTemplateRef<{ $el: HTMLElement }>('nextButton')

const round = computed(() => rounds[index.value])
const finished = computed(() => index.value >= rounds.length)
const isCorrect = computed(() => picked.value !== null && picked.value === round.value?.answer)

async function pick(verdict: Verdict) {
  if (picked.value || !round.value) return
  picked.value = verdict
  if (verdict === round.value.answer) score.value += 1
  await nextTick()
  nextButton.value?.$el.focus()
}

function next() {
  picked.value = null
  index.value += 1
}

function restart() {
  index.value = 0
  picked.value = null
  score.value = 0
}

function buttonColor(verdict: Verdict): string | undefined {
  if (!picked.value || !round.value) return undefined
  if (verdict === round.value.answer) return 'success'
  return verdict === picked.value ? 'error' : undefined
}
</script>

<template>
  <div class="aos">
    <template v-if="round && !finished">
      <div class="aos__counter text-label-medium text-medium-emphasis">{{ index + 1 }} / {{ rounds.length }}</div>

      <div class="aos__bar" aria-label="Что ввели в адресную строку">
        <v-icon :icon="mdiMagnify" size="20" class="aos__bar-icon" />
        <span class="aos__bar-text">{{ round.input }}</span>
        <span class="aos__caret" aria-hidden="true" />
      </div>

      <div class="aos__choices" role="group" aria-label="Что сделает браузер после Enter">
        <v-btn
          v-for="verdict in (['url', 'search'] as const)"
          :key="verdict"
          size="large"
          :prepend-icon="verdict === 'url' ? mdiWeb : mdiMagnify"
          :variant="buttonColor(verdict) ? 'tonal' : 'outlined'"
          :color="buttonColor(verdict)"
          :disabled="picked !== null && buttonColor(verdict) === undefined"
          class="aos__choice"
          @click="pick(verdict)"
        >
          {{ VERDICT_TEXT[verdict] }}
        </v-btn>
      </div>

      <div aria-live="polite">
        <template v-if="picked">
          <NoteBlock
            :label="isCorrect ? 'Верно' : `Нет: ${VERDICT_TEXT[round.answer].toLowerCase()}`"
            :icon="isCorrect ? mdiCheck : mdiClose"
            :color="isCorrect ? 'success' : 'error'"
          >
            <RichText :text="round.why" />
          </NoteBlock>
          <v-btn ref="nextButton" class="aos__next" color="primary" :append-icon="mdiArrowRight" @click="next">
            {{ index + 1 < rounds.length ? 'Следующий' : 'Итог' }}
          </v-btn>
        </template>
      </div>
    </template>

    <div v-else class="aos__done" aria-live="polite">
      <div class="text-headline-small font-weight-bold">{{ score }} из {{ rounds.length }}</div>
      <p class="text-body-medium">
        Браузер угадывает по форме: есть ли схема, точка с настоящей зоной, IP, порт, пробелы. Угадал «адрес» — дальше
        начинается путь по сети.
      </p>
      <v-btn variant="tonal" :prepend-icon="mdiRestart" @click="restart">Ещё раз</v-btn>
    </div>
  </div>
</template>

<style scoped>
.aos {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.aos p {
  margin: 0;
}

.aos__counter {
  font-variant-numeric: tabular-nums;
}

.aos__bar {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 52px;
  padding: 10px 16px;
  border-radius: 26px;
  background: rgb(var(--v-theme-surface-light));
}

.aos__bar-icon {
  opacity: 0.7;
}

.aos__bar-text {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 1.05rem;
  overflow-wrap: anywhere;
}

.aos__caret {
  width: 2px;
  height: 1.3em;
  margin-left: -8px;
  background: rgb(var(--v-theme-primary));
  animation: aos-blink 1s steps(1) infinite;
}

.aos__choices {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.aos__choice {
  height: auto !important;
  min-height: 52px;
  white-space: normal;
}

.aos__next {
  margin-top: 12px;
}

.aos__done {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
}

@keyframes aos-blink {
  50% {
    opacity: 0;
  }
}

@media (max-width: 400px) {
  .aos__choices {
    grid-template-columns: 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  .aos__caret {
    animation: none;
  }
}
</style>
