<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { mdiEyeOutline, mdiTimerOutline } from '@mdi/js'
import NoteBlock from '@/components/NoteBlock.vue'
import FactList from '@/lab/FactList.vue'
import StationLink from '@/lab/StationLink.vue'
import { resolveLabUrl, runFetch } from '@/lab/fetchLab'
import { formatMs } from '@/lab/format'
import type { Fact } from '@/lab/types'
import { useConnectionInfo } from '@/lab/useConnectionInfo'

const PING_COUNT = 5

const { hasNetworkInformation, info } = useConnectionInfo()

const pageFacts = computed<Fact[]>(() => [
  {
    label: 'navigator.onLine',
    value: info.value.online ? 'true' : 'false',
    mono: true,
    color: info.value.online ? 'success' : 'error',
    hint: info.value.online ? 'есть сетевое подключение (не значит, что есть интернет)' : 'браузер считает, что сети нет',
  },
  { label: 'location.protocol', value: location.protocol, mono: true, hint: location.protocol === 'https:' ? 'страница пришла по HTTPS' : 'без шифрования' },
  {
    label: 'isSecureContext',
    value: String(window.isSecureContext),
    mono: true,
    color: window.isSecureContext ? 'success' : 'warning',
    hint: 'HTTPS или localhost: открыты Service Worker, буфер обмена, crypto.subtle',
  },
  { label: 'location.host', value: location.host, mono: true, hint: 'хост и порт, если не стандартный' },
])

const networkFacts = computed<Fact[]>(() => {
  const value = info.value
  return [
    { label: 'effectiveType', value: value.effectiveType ?? '—', mono: true, hint: 'на какую сеть похоже: slow-2g, 2g, 3g, 4g' },
    { label: 'rtt', value: value.rtt === undefined ? '—' : `${value.rtt} мс`, hint: 'оценка round-trip, шаг 25 мс' },
    { label: 'downlink', value: value.downlink === undefined ? '—' : `${String(value.downlink).replace('.', ',')} Мбит/с`, hint: 'оценка скорости скачивания' },
    { label: 'saveData', value: value.saveData === undefined ? '—' : String(value.saveData), mono: true, hint: 'включён режим экономии трафика' },
  ]
})

const pings = shallowRef<number[]>([])
const pinging = shallowRef(false)
const pingError = shallowRef('')

const median = computed(() => {
  const sorted = [...pings.value].sort((a, b) => a - b)
  return sorted.length ? sorted[Math.floor(sorted.length / 2)]! : 0
})

async function measure() {
  const url = resolveLabUrl('./favicon.svg')
  if (!url || pinging.value) return
  pinging.value = true
  pingError.value = ''
  pings.value = []
  try {
    for (let index = 0; index < PING_COUNT; index += 1) {
      const result = await runFetch(url, 'HEAD', 'no-store')
      if (!result.ok) {
        pingError.value = 'Запрос не прошёл — похоже, сети нет.'
        return
      }
      const timing = result.timing
      const wait = timing && timing.requestStart > 0 ? timing.responseStart - timing.requestStart : result.duration
      pings.value = [...pings.value, wait]
    }
  } finally {
    pinging.value = false
  }
}
</script>

<template>
  <div class="lab-experiment">
    <p class="text-body-medium">Что браузер знает о твоём подключении прямо сейчас — и замер задержки до сервера этого сайта.</p>

    <FactList :facts="pageFacts" />

    <h3 class="lab-experiment__subtitle text-title-medium">Network Information API</h3>
    <template v-if="hasNetworkInformation">
      <FactList :facts="networkFacts" />
      <p class="text-body-small text-medium-emphasis">
        Это грубые оценки по недавним запросам, специально огрублённые ради приватности. «4g» значит просто «быстро», а не
        мобильную сеть.
      </p>
    </template>
    <v-alert v-else type="info" variant="tonal" density="compact">
      <code class="lab-mono">navigator.connection</code> есть только в браузерах на Chromium (Chrome, Edge, Opera, Android).
      Firefox и Safari его не дают — так что в коде всегда проверяй, есть ли он.
    </v-alert>

    <h3 class="lab-experiment__subtitle text-title-medium">Замерь задержку сам</h3>
    <p class="text-body-medium">
      {{ PING_COUNT }} крошечных HEAD-запросов подряд, мимо кэша. Считаем время от отправки запроса до первого байта ответа.
    </p>
    <div class="lab-row">
      <v-btn color="primary" variant="flat" :prepend-icon="mdiTimerOutline" :loading="pinging" @click="measure">Измерить</v-btn>
      <span v-if="pings.length === PING_COUNT" class="text-body-large font-weight-bold">медиана {{ formatMs(median) }}</span>
    </div>
    <div v-if="pings.length" class="lab-row" aria-live="polite">
      <v-chip v-for="(ping, index) in pings" :key="index" size="small" variant="tonal" :color="index === 0 ? 'warning' : 'phase-transport'">
        {{ formatMs(ping) }}
      </v-chip>
    </div>
    <p v-if="pings.length === PING_COUNT" class="text-body-small text-medium-emphasis">
      Это RTT до ближайшего сервера CDN плюс его время ответа. Первый замер бывает дольше: если соединение успело закрыться,
      его пришлось открывать заново.
    </p>
    <v-alert v-if="pingError" type="error" variant="tonal" density="compact">{{ pingError }}</v-alert>

    <NoteBlock label="Что заметить" :icon="mdiEyeOutline" color="secondary">
      <div class="lab-note">
        <p>
          Задержку (RTT) не ускорить толстым каналом: её задаёт расстояние и число переходов. Поэтому CDN ставит серверы
          ближе к тебе.
        </p>
        <div class="lab-row">
          <StationLink id="tcp" />
          <StationLink id="ip" />
          <StationLink id="url" />
        </div>
      </div>
    </NoteBlock>
  </div>
</template>
