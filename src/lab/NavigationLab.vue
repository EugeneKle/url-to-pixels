<script setup lang="ts">
import { computed } from 'vue'
import { mdiEyeOutline, mdiRefresh } from '@mdi/js'
import NoteBlock from '@/components/NoteBlock.vue'
import FactList from '@/lab/FactList.vue'
import StationLink from '@/lab/StationLink.vue'
import TimingWaterfall from '@/lab/TimingWaterfall.vue'
import { formatBytes, formatMs } from '@/lab/format'
import {
  cacheStatus,
  cacheStatusLabels,
  compressionRatio,
  explainZeros,
  navigationRows,
  responseStatus,
} from '@/lab/timing'
import type { Fact } from '@/lab/types'
import { useNavigationEntry } from '@/lab/useNavigationEntry'

const { supported, entry, complete, missing } = useNavigationEntry()

const navigationTypeLabels: Record<string, string> = {
  navigate: 'обычный переход',
  reload: 'перезагрузка',
  back_forward: 'назад / вперёд',
  prerender: 'предзагрузка',
}

const rows = computed(() => (entry.value ? navigationRows(entry.value) : []))
const zeros = computed(() => (entry.value ? explainZeros(entry.value, location.protocol, location.hostname) : []))
const protocol = computed(() => entry.value?.nextHopProtocol ?? '')

const summary = computed<Fact[]>(() => {
  const e = entry.value
  if (!e) return []
  const status = responseStatus(e)
  return [
    {
      label: 'Протокол',
      value: protocol.value || 'не указан',
      mono: true,
      hint: protocol.value ? 'nextHopProtocol' : 'пусто — так бывает, когда ответ из кэша',
    },
    { label: 'Как открыли', value: navigationTypeLabels[e.type] ?? e.type, hint: `type: ${e.type}` },
    ...(status ? [{ label: 'Статус', value: String(status), mono: true, hint: 'responseStatus' }] : []),
    { label: 'Документ', value: cacheStatusLabels[cacheStatus(e)], hint: 'по transferSize' },
    { label: 'TTFB', value: formatMs(e.responseStart), hint: 'от старта до первого байта' },
    {
      label: 'DOMContentLoaded',
      value: e.domContentLoadedEventEnd > 0 ? formatMs(e.domContentLoadedEventEnd) : '…',
      hint: 'DOM готов, скрипты отработали',
    },
    { label: 'load', value: complete.value ? formatMs(e.loadEventEnd) : '…', hint: 'догрузилось всё' },
  ]
})

const sizes = computed<Fact[]>(() => {
  const e = entry.value
  if (!e) return []
  return [
    { label: 'transferSize', value: formatBytes(e.transferSize), hint: 'всё, что пришло по сети, вместе с заголовками' },
    { label: 'encodedBodySize', value: formatBytes(e.encodedBodySize), hint: 'тело как пришло (сжатое)' },
    { label: 'decodedBodySize', value: formatBytes(e.decodedBodySize), hint: 'тело после распаковки' },
  ]
})

const compressionText = computed(() => {
  const e = entry.value
  if (!e) return ''
  const status = cacheStatus(e)
  if (status === 'cache') return 'transferSize = 0 — по сети не пришло ни байта: документ из кэша.'
  if (status === 'revalidated') {
    return 'Браузер спросил сервер «изменилось?», тот ответил 304: по сети пришли только заголовки, а тело взято из кэша.'
  }
  const ratio = compressionRatio(e)
  if (ratio) {
    return `Тело сжато примерно в ${ratio.toFixed(1).replace('.', ',')} раза. Каким алгоритмом (gzip, br, zstd) — видно в заголовке Content-Encoding во вкладке Network.`
  }
  if (e.encodedBodySize > 0) return 'Тело пришло без сжатия: encoded = decoded. Dev-сервер на localhost обычно не сжимает.'
  return ''
})

function reload() {
  location.reload()
}
</script>

<template>
  <div class="lab-experiment">
    <v-alert v-if="!supported || missing" type="info" variant="tonal">
      Этот браузер не отдаёт Navigation Timing API, поэтому замер недоступен. Открой лабораторию в свежем Chrome,
      Firefox или Safari.
    </v-alert>

    <template v-else-if="entry">
      <p class="text-body-medium">
        Это настоящие цифры: браузер сам записал, как загружался документ этой страницы. Переходы по разделам сайта
        замер не меняют — он про последнюю полную загрузку.
      </p>

      <FactList :facts="summary" />

      <h3 class="lab-experiment__subtitle text-title-medium">Водопад загрузки документа</h3>
      <TimingWaterfall :rows="rows" label="Фазы загрузки документа" />
      <p v-if="protocol === 'h3'" class="text-body-small text-medium-emphasis">
        Здесь h3: TCP нет вообще. QUIC делает транспорт и TLS одним рукопожатием, поэтому браузер может записать всё
        его время в одну из строк.
      </p>

      <ul v-if="zeros.length" class="lab-experiment__list text-body-medium">
        <li v-for="zero in zeros" :key="zero.id">{{ zero.text }}</li>
      </ul>

      <h3 class="lab-experiment__subtitle text-title-medium">Сколько весил HTML</h3>
      <FactList :facts="sizes" />
      <p v-if="compressionText" class="text-body-medium">{{ compressionText }}</p>

      <div class="lab-row">
        <v-btn color="primary" variant="flat" :prepend-icon="mdiRefresh" @click="reload">Перезагрузить и измерить заново</v-btn>
      </div>
      <p class="text-body-small text-medium-emphasis">
        Сравни обычную перезагрузку и «жёсткую» — Ctrl+Shift+R (на Mac ⌘+Shift+R): во второй браузер не трогает кэш.
      </p>

      <NoteBlock label="Что заметить" :icon="mdiEyeOutline" color="secondary">
        <div class="lab-note">
          <p>
            Первая загрузка платит за DNS, соединение и TLS. При перезагрузке они часто нулевые — соединение уже открыто.
            TTFB — это и сеть, и время сервера.
          </p>
          <div class="lab-row">
            <StationLink id="full-journey" />
            <StationLink id="tcp" />
            <StationLink id="tls" />
            <StationLink id="caching-cookies" />
          </div>
        </div>
      </NoteBlock>
    </template>

    <v-progress-linear v-else indeterminate color="primary" aria-label="Читаю замеры" />
  </div>
</template>
