<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { mdiAlertCircleOutline, mdiGestureTap, mdiServerOutline } from '@mdi/js'
import NoteBlock from '@/components/NoteBlock.vue'
import RichText from '@/components/RichText.vue'
import { parseUrlInput, safeDecode, type ParsedUrl, type PartKind, type UrlPart } from '../dissect'

const DEFAULT_URL = 'https://docs.example.com:8080/guide/intro?lang=ru&page=2#install'

const presets = [
  { label: 'С портом', value: DEFAULT_URL },
  { label: 'YouTube', value: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s' },
  { label: 'Кириллица', value: 'https://пример.рф/поиск?q=кот и пёс' },
  { label: 'Локальный dev', value: 'http://localhost:5173/#/profile' },
  { label: 'Без схемы', value: 'github.com/vuejs/core' },
  { label: 'Этот сайт', value: window.location.href },
]

const COLORS: Record<PartKind, string> = {
  scheme: 'phase-security',
  credentials: 'warning',
  subdomain: 'phase-network',
  domain: 'phase-browser',
  tld: 'phase-naming',
  host: 'phase-browser',
  port: 'phase-transport',
  path: 'phase-http',
  query: 'phase-render',
  fragment: 'phase-finale',
}

const LABELS: Record<PartKind, string> = {
  scheme: 'схема',
  credentials: 'логин',
  subdomain: 'поддомен',
  domain: 'домен',
  tld: 'зона',
  host: 'хост',
  port: 'порт',
  path: 'путь',
  query: 'query',
  fragment: 'fragment',
}

const input = shallowRef(DEFAULT_URL)
const selected = shallowRef<PartKind | null>(null)

const result = computed(() => parseUrlInput(input.value))
const parsed = computed<ParsedUrl | null>(() => (result.value.ok ? result.value.value : null))
const selectedPart = computed(() => parsed.value?.parts.find((part) => part.kind === selected.value))
const isHttp = computed(() => parsed.value?.url.protocol === 'http:' || parsed.value?.url.protocol === 'https:')

function hostNote(part: UrlPart): string {
  return part.text.startsWith('xn--')
    ? '\n\nБуквы не латинские, поэтому в сеть уходит **punycode**: `xn--…` — так кодируют такие домены.'
    : ''
}

function explain(part: UrlPart, value: ParsedUrl): string {
  switch (part.kind) {
    case 'scheme':
      if (part.text === 'https') return '[[scheme|Схема]]: как разговаривать с сервером. `https` — HTTP внутри шифрованного [[tls|TLS]].'
      if (part.text === 'http') return '[[scheme|Схема]]: как разговаривать с сервером. `http` — без шифрования, всё видно по дороге.'
      return `[[scheme|Схема]] \`${part.text}\` — это вообще не веб-страница: браузер передаст адрес другой программе или обработает сам.`
    case 'credentials':
      return 'Логин и пароль прямо в адресе. Устаревший способ: браузеры его прячут или предупреждают.'
    case 'subdomain':
      return `Поддомен. Владелец домена заводит их сам, сколько хочет: \`www\`, \`docs\`, \`api\`.${hostNote(part)}`
    case 'domain': {
      const suffix = value.parts.find((item) => item.kind === 'tld')?.text ?? ''
      if (suffix.includes('.')) {
        return `[[domain|Домен]] внутри \`${suffix}\`: такие имена выдаёт владелец этого суффикса — регистратор или сервис вроде GitHub Pages.${hostNote(part)}`
      }
      return `[[domain|Домен]] — то, что покупают у регистратора. Вместе с зоной: \`${part.text}.${suffix}\`.${hostNote(part)}`
    }
    case 'tld':
      if (part.text.includes('.')) {
        return `\`${part.text}\` — не одна зона, а публичный суффикс: имена под ним раздают, как под зоной. Сама [[tld|TLD]] здесь — \`${part.text.split('.').at(-1)}\`.${hostNote(part)}`
      }
      return `Зона верхнего уровня, [[tld|TLD]]: \`com\`, \`ru\`, \`dev\`. Хост читается справа налево — от зоны к поддомену.${hostNote(part)}`
    case 'host':
      if (value.hostKind === 'ip') return '[[host|Хост]] — сразу [[ip-address|IP-адрес]]. DNS не нужен: браузер уже знает, куда идти.'
      if (value.hostKind === 'localhost') return '`localhost` — всегда твой собственный компьютер (`127.0.0.1` или `::1`). DNS браузер даже не спрашивает.'
      return `Имя без точки. Такие ищут в локальной сети или в файле \`hosts\`, а не в публичном DNS.${hostNote(part)}`
    case 'port':
      return part.implicit
        ? 'Порт в адресе не написан — значит стандартный: **443** для `https`, **80** для `http`. Он есть, просто скрыт.'
        : '[[port|Порт]] — номер «двери» на сервере. Написан явно, потому что не стандартный.'
    case 'path':
      return '[[path|Путь]] — какой ресурс нужен. Что он значит, решает сервер (или роутер SPA).'
    case 'query':
      return '[[query-string|Query string]]: пары `ключ=значение` через `&`. Уходит на сервер вместе с путём.'
    case 'fragment':
      return '[[fragment|Fragment]] — место на странице. **На сервер не уходит никогда**: его читает только браузер и JS через `location.hash`.'
  }
}

const explanation = computed(() => (selectedPart.value && parsed.value ? explain(selectedPart.value, parsed.value) : ''))

const decoded = computed(() => {
  const part = selectedPart.value
  if (!part || !['path', 'query', 'fragment'].includes(part.kind)) return ''
  const value = safeDecode(part.text)
  return value === part.text ? '' : value
})

const params = computed(() =>
  selectedPart.value?.kind === 'query' && parsed.value ? [...parsed.value.url.searchParams.entries()] : [],
)

function select(kind: PartKind) {
  selected.value = selected.value === kind ? null : kind
}

function partStyle(part: UrlPart) {
  return { '--part-color': `var(--v-theme-${COLORS[part.kind]})` }
}
</script>

<template>
  <div class="dissector">
    <v-text-field
      v-model="input"
      class="dissector__input"
      label="Адрес"
      variant="outlined"
      density="comfortable"
      hide-details
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
    />

    <div class="dissector__presets" role="group" aria-label="Примеры адресов">
      <v-chip
        v-for="preset in presets"
        :key="preset.label"
        size="small"
        :variant="input === preset.value ? 'flat' : 'outlined'"
        :color="input === preset.value ? 'primary' : undefined"
        @click="input = preset.value"
      >
        {{ preset.label }}
      </v-chip>
    </div>

    <NoteBlock v-if="!result.ok" label="Не получается разобрать" :icon="mdiAlertCircleOutline" color="warning">
      {{ result.reason }}
    </NoteBlock>

    <template v-else-if="parsed">
      <p v-if="parsed.addedScheme" class="dissector__hint text-body-small text-medium-emphasis">
        Схемы нет — браузер допишет её сам. Современные браузеры сначала пробуют <code>https://</code>.
      </p>

      <div class="dissector__line" role="group" aria-label="Части адреса">
        <span v-for="part in parsed.parts" :key="part.kind" class="dissector__chunk">
          <span v-if="part.prefix" class="dissector__sep" aria-hidden="true">{{ part.prefix }}</span>
          <button
            type="button"
            class="dissector__part"
            :class="{ 'dissector__part--active': selected === part.kind, 'dissector__part--implicit': part.implicit }"
            :style="partStyle(part)"
            :aria-pressed="selected === part.kind"
            @click="select(part.kind)"
          >
            <span class="dissector__text">{{ part.text }}</span>
            <span class="dissector__label">{{ part.implicit ? 'порт (скрыт)' : LABELS[part.kind] }}</span>
          </button>
        </span>
      </div>

      <div aria-live="polite">
        <NoteBlock
          v-if="selectedPart"
          :label="selectedPart.implicit ? 'порт по умолчанию' : LABELS[selectedPart.kind]"
          :color="COLORS[selectedPart.kind]"
        >
          <RichText :text="explanation" />
          <p v-if="decoded" class="dissector__extra">
            Человек читает так: <code>{{ decoded }}</code>
          </p>
          <ul v-if="params.length" class="dissector__params">
            <li v-for="([key, value], index) in params" :key="index">
              <code>{{ key }}</code> = <code>{{ value }}</code>
            </li>
          </ul>
        </NoteBlock>
        <p v-else class="dissector__tap text-body-medium text-medium-emphasis">
          <v-icon :icon="mdiGestureTap" size="18" />
          Нажми на любую цветную часть
        </p>
      </div>

      <div class="dissector__server">
        <div class="dissector__server-head text-label-large">
          <v-icon :icon="mdiServerOutline" size="18" />
          {{ isHttp ? 'Что получит сервер' : 'Origin' }}
        </div>
        <template v-if="isHttp">
          <code class="dissector__code">GET {{ parsed.url.pathname }}{{ parsed.url.search }}</code>
          <code class="dissector__code">Host: {{ parsed.url.host }}</code>
          <p class="text-body-small text-medium-emphasis">
            <span v-if="parsed.url.hash">Fragment <code>{{ parsed.url.hash }}</code> не отправляется. </span>
            <span>Origin этого адреса: <code>{{ parsed.url.origin }}</code></span>
          </p>
        </template>
        <p v-else class="text-body-small text-medium-emphasis">
          <code>{{ parsed.url.origin }}</code> — у такой схемы нет обычного origin, и HTTP-запроса не будет.
        </p>
      </div>
    </template>
  </div>
</template>

<style scoped>
.dissector {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.dissector p {
  margin: 0;
}

.dissector__input :deep(input) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.95rem;
}

.dissector__presets {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.dissector__line {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  row-gap: 8px;
  padding: 12px;
  border-radius: 12px;
  background: rgb(var(--v-theme-surface-light));
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.dissector__chunk {
  display: inline-flex;
  align-items: flex-start;
  min-width: 0;
  max-width: 100%;
}

.dissector__sep {
  padding: 4px 1px 0;
  font-size: 1rem;
  line-height: 1.5;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.dissector__part {
  display: inline-flex;
  flex-direction: column;
  align-items: flex-start;
  max-width: 100%;
  min-width: 0;
  padding: 4px 6px 3px;
  border: 2px solid transparent;
  border-radius: 8px;
  background: color-mix(in srgb, rgb(var(--part-color)) 16%, transparent);
  color: rgb(var(--part-color));
  font: inherit;
  text-align: start;
  cursor: pointer;
  transition: border-color 150ms ease;
}

.dissector__part:hover {
  border-color: color-mix(in srgb, rgb(var(--part-color)) 50%, transparent);
}

.dissector__part--active {
  border-color: rgb(var(--part-color));
}

.dissector__part--implicit {
  border-style: dashed;
  border-color: color-mix(in srgb, rgb(var(--part-color)) 60%, transparent);
  background: transparent;
}

.dissector__part--implicit.dissector__part--active {
  border-color: rgb(var(--part-color));
}

.dissector__text {
  max-width: 100%;
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.dissector__label {
  font-family: var(--v-font-body);
  font-size: 0.6875rem;
  line-height: 1.2;
  opacity: 0.85;
}

.dissector__hint code,
.dissector__extra code,
.dissector__params code,
.dissector__server code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  overflow-wrap: anywhere;
}

.dissector__extra {
  margin-top: 8px !important;
}

.dissector__params {
  margin: 8px 0 0;
  padding-left: 20px;
}

.dissector__tap {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 48px;
}

.dissector__server {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 16px;
  border-radius: 12px;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.dissector__server-head {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 2px;
}

.dissector__code {
  font-size: 0.9rem;
  overflow-wrap: anywhere;
}

@media (prefers-reduced-motion: reduce) {
  .dissector__part {
    transition: none;
  }
}
</style>
