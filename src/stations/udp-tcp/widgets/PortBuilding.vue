<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { mdiArrowRight, mdiEmailOutline, mdiHomeCity, mdiRestart } from '@mdi/js'
import RichText from '@/components/RichText.vue'
import { DOORS, doorFor, PACKETS, SERVER_IP, type Door } from './ports'

const position = shallowRef(0)
const wrong = shallowRef<ReadonlySet<number>>(new Set())
const solved = shallowRef(false)
const firstTry = shallowRef(0)

const packet = computed(() => PACKETS[position.value])
const finished = computed(() => position.value >= PACKETS.length)
const lastWrong = computed(() => {
  const indexes = [...wrong.value]
  const index = indexes.at(-1)
  return index === undefined ? undefined : DOORS[index]
})

function doorLabel(door: Door): string {
  return door.port === null ? '—' : String(door.port)
}

function stateOf(index: number): 'idle' | 'wrong' | 'right' {
  if (wrong.value.has(index)) return 'wrong'
  if (solved.value && packet.value && DOORS[index] === doorFor(packet.value.port)) return 'right'
  return 'idle'
}

function knock(index: number) {
  const door = DOORS[index]
  if (!door || !packet.value || solved.value || wrong.value.has(index)) return
  if (door === doorFor(packet.value.port)) {
    solved.value = true
    if (wrong.value.size === 0) firstTry.value += 1
  } else {
    wrong.value = new Set([...wrong.value, index])
  }
}

function next() {
  position.value += 1
  wrong.value = new Set()
  solved.value = false
}

function restart() {
  position.value = 0
  wrong.value = new Set()
  solved.value = false
  firstTry.value = 0
}
</script>

<template>
  <div class="ports">
    <div v-if="packet" class="ports__packet">
      <v-icon :icon="mdiEmailOutline" size="28" class="ports__packet-icon" />
      <div class="ports__packet-body">
        <span class="text-label-medium text-medium-emphasis">
          Пакет {{ position + 1 }} из {{ PACKETS.length }} · кому: <code>{{ SERVER_IP }}:{{ solved ? packet.port : '?' }}</code>
        </span>
        <RichText class="text-body-large" :text="packet.text" inline />
      </div>
    </div>

    <div class="ports__building">
      <div class="ports__roof text-label-large">
        <v-icon :icon="mdiHomeCity" size="20" />
        Сервер {{ SERVER_IP }}
      </div>
      <div class="ports__doors" role="group" aria-label="Двери-порты">
        <button
          v-for="(door, index) in DOORS"
          :key="door.name"
          type="button"
          class="ports__door"
          :class="`ports__door--${stateOf(index)}`"
          :disabled="finished || solved || stateOf(index) === 'wrong'"
          :aria-label="door.port === null ? 'Закрытая дверь: никто не слушает' : `Порт ${door.port}, ${door.name}`"
          @click="knock(index)"
        >
          <span class="ports__port">{{ doorLabel(door) }}</span>
          <span class="text-label-large">{{ door.name }}</span>
          <span class="ports__program text-label-small">{{ door.program }}</span>
        </button>
      </div>
    </div>

    <div aria-live="polite">
      <div v-if="packet && solved" class="ports__feedback ports__feedback--right">
        <RichText class="text-body-medium" :text="packet.explain" />
        <v-btn class="ports__next" color="primary" :append-icon="mdiArrowRight" @click="next">
          {{ position === PACKETS.length - 1 ? 'Готово' : 'Следующий пакет' }}
        </v-btn>
      </div>
      <div v-else-if="packet && lastWrong" class="ports__feedback ports__feedback--wrong text-body-medium">
        За дверью «{{ lastWrong.name }}» — {{ lastWrong.program }}. Попробуй другую.
      </div>
      <div v-else-if="finished" class="ports__feedback ports__feedback--right">
        <p class="text-body-medium">
          Все пакеты доставлены, с первой попытки — {{ firstTry }} из {{ PACKETS.length }}. Один IP, много программ: порт решает, кому достанется пакет.
        </p>
        <v-btn class="ports__next" variant="tonal" :prepend-icon="mdiRestart" @click="restart">Ещё раз</v-btn>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ports {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.ports__packet {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 16px;
  border: 2px dashed rgba(var(--v-theme-on-surface), 0.3);
  border-radius: 12px;
}

.ports__packet-icon {
  flex: none;
  color: rgb(var(--v-theme-phase-transport));
}

.ports__packet-body {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.ports__packet-body code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.ports__building {
  border-radius: 16px;
  background: rgb(var(--v-theme-surface-light));
  overflow: hidden;
}

.ports__roof {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 8px;
  background: color-mix(in srgb, rgb(var(--v-theme-phase-transport)) 22%, transparent);
  color: rgb(var(--v-theme-phase-transport));
  font-weight: 600;
}

.ports__doors {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  padding: 12px;
}

.ports__door {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  min-height: 92px;
  padding: 8px 4px;
  border: 2px solid rgba(var(--v-theme-on-surface), 0.2);
  border-radius: 10px 10px 4px 4px;
  background: rgb(var(--v-theme-surface));
  color: inherit;
  font: inherit;
  cursor: pointer;
  transition:
    border-color 150ms ease,
    background-color 150ms ease;
}

.ports__door:hover:not(:disabled) {
  border-color: rgb(var(--v-theme-phase-transport));
}

.ports__door:disabled {
  cursor: default;
}

.ports__door--wrong {
  border-color: rgb(var(--v-theme-error));
  background: color-mix(in srgb, rgb(var(--v-theme-error)) 12%, rgb(var(--v-theme-surface)));
  opacity: 0.75;
}

.ports__door--right {
  border-color: rgb(var(--v-theme-success));
  background: color-mix(in srgb, rgb(var(--v-theme-success)) 18%, rgb(var(--v-theme-surface)));
}

.ports__port {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 1.375rem;
  font-weight: 700;
  line-height: 1.3;
}

.ports__program {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  text-align: center;
  line-height: 1.2;
}

.ports__feedback {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 16px;
  border-radius: 12px;
  border-left: 4px solid rgb(var(--ports-color));
  background: color-mix(in srgb, rgb(var(--ports-color)) 12%, transparent);
}

.ports__feedback p {
  margin: 0;
}

.ports__feedback--right {
  --ports-color: var(--v-theme-success);
}

.ports__feedback--wrong {
  --ports-color: var(--v-theme-error);
}

.ports__next {
  align-self: flex-start;
}

@media (prefers-reduced-motion: reduce) {
  .ports__door {
    transition: none;
  }
}
</style>
