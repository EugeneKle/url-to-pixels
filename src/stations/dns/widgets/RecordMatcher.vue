<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef } from 'vue'
import { mdiArrowRight, mdiCheck, mdiClose, mdiRestart } from '@mdi/js'
import NoteBlock from '@/components/NoteBlock.vue'
import RichText from '@/components/RichText.vue'

const RECORD_TYPES = ['A', 'AAAA', 'CNAME', 'MX', 'TXT'] as const
type RecordType = (typeof RECORD_TYPES)[number]

interface Situation {
  text: string
  answer: RecordType
  explain: string
}

const situations: Situation[] = [
  {
    text: 'Сайт живёт на сервере с адресом `203.0.113.10`.',
    answer: 'A',
    explain: '**A** (address) — имя → IPv4-адрес. Самая частая запись.',
  },
  {
    text: 'У того же сервера есть IPv6-адрес `2001:db8::10`.',
    answer: 'AAAA',
    explain: '**AAAA** — имя → IPv6. IPv6 в четыре раза длиннее IPv4 (128 бит против 32) — отсюда четыре буквы.',
  },
  {
    text: '`www.shop.com` должен вести на CDN `shop.cdn-provider.net`. Какие там IP, решает сам CDN и меняет их когда хочет.',
    answer: 'CNAME',
    explain: '**CNAME** — имя → другое имя. Ты указываешь только имя CDN, а IP за ним он меняет сам. Ограничение: на корень зоны (`shop.com`) CNAME ставить нельзя — только на поддомен вроде `www`.',
  },
  {
    text: 'Письма на `hello@shop.com` должны приходить в почтовый сервис.',
    answer: 'MX',
    explain: '**MX** (mail exchange) говорит почтовым серверам, куда доставлять письма для домена. К сайту отношения не имеет.',
  },
  {
    text: 'Сервис аналитики просит доказать, что домен твой: «добавь строку `verify=abc123`».',
    answer: 'TXT',
    explain: '**TXT** — произвольный текст. Им подтверждают владение доменом и настраивают защиту почты (SPF, DKIM).',
  },
]

const index = shallowRef(0)
const wrong = shallowRef<ReadonlySet<RecordType>>(new Set())
const solved = shallowRef(false)
const firstTry = shallowRef(0)
const nextButton = useTemplateRef<{ $el: HTMLElement }>('nextButton')

const situation = computed(() => situations[index.value])
const finished = computed(() => index.value >= situations.length)

async function pick(type: RecordType) {
  const current = situation.value
  if (!current || solved.value || wrong.value.has(type)) return
  if (type !== current.answer) {
    wrong.value = new Set([...wrong.value, type])
    return
  }
  solved.value = true
  if (wrong.value.size === 0) firstTry.value += 1
  await nextTick()
  nextButton.value?.$el.focus()
}

function next() {
  index.value += 1
  wrong.value = new Set()
  solved.value = false
}

function restart() {
  index.value = 0
  wrong.value = new Set()
  solved.value = false
  firstTry.value = 0
}

function stateOf(type: RecordType): 'correct' | 'wrong' | 'idle' {
  if (solved.value && type === situation.value?.answer) return 'correct'
  return wrong.value.has(type) ? 'wrong' : 'idle'
}
</script>

<template>
  <div class="matcher">
    <template v-if="situation && !finished">
      <div class="matcher__counter text-label-medium text-medium-emphasis">Ситуация {{ index + 1 }} из {{ situations.length }}</div>

      <div class="matcher__situation">
        <RichText class="text-body-large" :text="situation.text" />
      </div>

      <div class="matcher__types" role="group" aria-label="Тип записи">
        <v-btn
          v-for="type in RECORD_TYPES"
          :key="type"
          class="matcher__type"
          :variant="stateOf(type) === 'idle' ? 'outlined' : 'tonal'"
          :color="stateOf(type) === 'correct' ? 'success' : stateOf(type) === 'wrong' ? 'error' : undefined"
          :disabled="stateOf(type) === 'wrong' || (solved && stateOf(type) !== 'correct')"
          :aria-pressed="stateOf(type) !== 'idle'"
          @click="pick(type)"
        >
          {{ type }}
        </v-btn>
      </div>

      <div aria-live="polite">
        <p v-if="!solved && wrong.size > 0" class="matcher__retry text-body-medium">
          <v-icon :icon="mdiClose" size="18" color="error" /> Не она. Попробуй другую.
        </p>
        <template v-if="solved">
          <NoteBlock :label="wrong.size === 0 ? 'Верно, с первой попытки' : 'Верно'" :icon="mdiCheck" color="success">
            <RichText :text="situation.explain" />
          </NoteBlock>
          <v-btn ref="nextButton" class="matcher__next" color="primary" :append-icon="mdiArrowRight" @click="next">
            {{ index + 1 < situations.length ? 'Следующая' : 'Итог' }}
          </v-btn>
        </template>
      </div>
    </template>

    <div v-else class="matcher__done" aria-live="polite">
      <div class="text-headline-small font-weight-bold">{{ firstTry }} из {{ situations.length }} с первой попытки</div>
      <p class="text-body-medium">
        Для фронтенда главное — A, AAAA и CNAME. Остальные встретишь, когда будешь настраивать почту или подтверждать
        домен.
      </p>
      <v-btn variant="tonal" :prepend-icon="mdiRestart" @click="restart">Ещё раз</v-btn>
    </div>
  </div>
</template>

<style scoped>
.matcher {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.matcher p {
  margin: 0;
}

.matcher__situation {
  padding: 14px 16px;
  border-radius: 12px;
  background: rgb(var(--v-theme-surface-light));
}

.matcher__types {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.matcher__type {
  flex: 1 1 56px;
  min-width: 56px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-weight: 700;
}

.matcher__retry {
  display: flex;
  align-items: center;
  gap: 6px;
}

.matcher__next {
  margin-top: 12px;
}

.matcher__done {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
}
</style>
