<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { mdiCheck, mdiShuffleVariant } from '@mdi/js'
import { DEFAULT_ARRIVAL, FIRST_SEQ, lastByte, SEGMENTS, shuffled } from './segments'

const arrival = shallowRef<number[]>(DEFAULT_ARRIVAL)
const taken = shallowRef<number[]>([])
const acks = shallowRef<number[]>([])
const message = shallowRef<{ right: boolean; text: string } | null>(null)

const expected = computed(() => {
  const last = SEGMENTS[taken.value.at(-1) ?? -1]
  return last ? lastByte(last) + 1 : FIRST_SEQ
})
const done = computed(() => taken.value.length === SEGMENTS.length)
const stream = computed(() => taken.value.map((index) => SEGMENTS[index]?.text ?? '').join(''))

function pick(index: number) {
  const segment = SEGMENTS[index]
  if (!segment || taken.value.includes(index)) return
  if (segment.seq !== expected.value) {
    message.value = {
      right: false,
      text: `seq=${segment.seq} — это байты ${segment.seq}–${lastByte(segment)}, а ждём ${expected.value}. TCP придержит его в буфере до прихода ${expected.value}.`,
    }
    return
  }
  const next = lastByte(segment) + 1
  taken.value = [...taken.value, index]
  acks.value = [...acks.value, next]
  message.value = {
    right: true,
    text: `Байты ${segment.seq}–${lastByte(segment)} на месте. Браузер отвечает ACK ${next}: «всё до ${next - 1} есть, жду ${next}».`,
  }
}

function restart() {
  arrival.value = shuffled(SEGMENTS.length)
  taken.value = []
  acks.value = []
  message.value = null
}
</script>

<template>
  <div class="seq-game">
    <div class="seq-game__expected">
      <span class="text-label-large">Жду байт №</span>
      <span class="seq-game__expected-value">{{ expected }}</span>
    </div>

    <div class="seq-game__segments" role="group" aria-label="Пришедшие сегменты">
      <button
        v-for="index in arrival"
        :key="index"
        type="button"
        class="seq-game__segment"
        :class="{ 'seq-game__segment--taken': taken.includes(index) }"
        :disabled="taken.includes(index)"
        :aria-label="`seq ${SEGMENTS[index]?.seq}, ${SEGMENTS[index]?.length} байт${taken.includes(index) ? ', уже собран' : ''}`"
        @click="pick(index)"
      >
        <span class="seq-game__meta">
          <strong>seq={{ SEGMENTS[index]?.seq }}</strong>
          <span class="text-medium-emphasis">{{ SEGMENTS[index]?.length }} байт</span>
          <v-icon v-if="taken.includes(index)" :icon="mdiCheck" size="16" color="success" />
        </span>
        <code class="seq-game__payload">{{ SEGMENTS[index]?.text }}</code>
      </button>
    </div>

    <div aria-live="polite">
      <p v-if="message" class="seq-game__message text-body-medium" :class="message.right ? 'seq-game__message--right' : 'seq-game__message--wrong'">
        {{ message.text }}
      </p>
    </div>

    <div class="seq-game__stream">
      <span class="text-label-medium text-medium-emphasis">Что получил браузер</span>
      <code class="seq-game__stream-text">{{ stream }}<span v-if="!done" class="seq-game__caret">▍</span></code>
      <div v-if="acks.length > 0" class="seq-game__acks">
        <span v-for="ack in acks" :key="ack" class="seq-game__ack text-label-medium">ACK {{ ack }}</span>
      </div>
    </div>

    <div v-if="done" class="seq-game__done">
      <p class="text-body-medium">
        Поток собран. Порядок прихода не важен — номера всё расставили. Ни одного байта не пропало, иначе ACK застрял бы на дыре.
      </p>
      <v-btn variant="tonal" :prepend-icon="mdiShuffleVariant" @click="restart">Перемешать заново</v-btn>
    </div>
  </div>
</template>

<style scoped>
.seq-game {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.seq-game__expected {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.seq-game__expected-value {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 1.75rem;
  font-weight: 700;
  color: rgb(var(--v-theme-phase-transport));
}

.seq-game__segments {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 8px;
}

.seq-game__segment {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  min-width: 0;
  padding: 10px 12px;
  border: 2px solid rgba(var(--v-theme-on-surface), 0.2);
  border-radius: 10px;
  background: rgb(var(--v-theme-surface-light));
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    border-color 150ms ease,
    opacity 150ms ease;
}

.seq-game__segment:hover:not(:disabled) {
  border-color: rgb(var(--v-theme-phase-transport));
}

.seq-game__segment--taken {
  opacity: 0.5;
  cursor: default;
}

.seq-game__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  font-size: 0.875rem;
}

.seq-game__payload,
.seq-game__stream-text {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  overflow-wrap: anywhere;
}

.seq-game__payload {
  font-size: 0.875rem;
}

.seq-game__message {
  margin: 0;
  padding: 10px 14px;
  border-radius: 12px;
  border-left: 4px solid rgb(var(--seq-color));
  background: color-mix(in srgb, rgb(var(--seq-color)) 12%, transparent);
}

.seq-game__message--right {
  --seq-color: var(--v-theme-success);
}

.seq-game__message--wrong {
  --seq-color: var(--v-theme-warning);
}

.seq-game__stream {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 16px;
  border-radius: 12px;
  background: rgb(var(--v-theme-surface-light));
}

.seq-game__stream-text {
  min-height: 1.5em;
}

.seq-game__caret {
  color: rgb(var(--v-theme-phase-transport));
  animation: seq-blink 1s steps(1) infinite;
}

.seq-game__acks {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.seq-game__ack {
  padding: 2px 8px;
  border-radius: 8px;
  background: color-mix(in srgb, rgb(var(--v-theme-success)) 16%, transparent);
  color: rgb(var(--v-theme-success));
  font-variant-numeric: tabular-nums;
}

.seq-game__done {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}

.seq-game__done p {
  margin: 0;
}

@keyframes seq-blink {
  50% {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .seq-game__segment {
    transition: none;
  }

  .seq-game__caret {
    animation: none;
  }
}
</style>
