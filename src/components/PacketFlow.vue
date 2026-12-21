<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { mdiArrowRight, mdiPause, mdiPlay, mdiRestart, mdiStepForward } from '@mdi/js'
import RichText from '@/components/RichText.vue'
import type { FlowActor, FlowMessage } from '@/types'

const props = withDefaults(
  defineProps<{
    actors: FlowActor[]
    messages: FlowMessage[]
    autoplay?: boolean
    stepMs?: number
  }>(),
  { autoplay: false, stepMs: 1600 },
)

const emit = defineEmits<{ done: [] }>()

const ROW_HEIGHT = 68
const LINE_OFFSET = 42
const TOP_PADDING = 6
const BOTTOM_PADDING = 14
const LIFELINE_GAP = 5
const HEAD_LENGTH = 10
const SELF_LOOP_WIDTH = 26

interface Box {
  left: number
  top: number
  width: number
}

interface Row {
  index: number
  message: FlowMessage
  color: string
  y: number
  self: boolean
  start: number
  end: number
  lineEnd: number
  direction: 1 | -1
  selfX: number
  label: Box
  note: Box
  align: 'center' | 'start' | 'end'
}

const current = shallowRef(-1)
const playing = shallowRef(false)
const width = shallowRef(0)
const reducedMotion = shallowRef(false)

const stage = useTemplateRef<HTMLElement>('stage')
const packet = useTemplateRef<SVGGElement>('packet')
const detailPanel = useTemplateRef<HTMLElement>('detailPanel')

let timer: ReturnType<typeof setTimeout> | undefined
let resizeObserver: ResizeObserver | undefined

const total = computed(() => props.messages.length)
const isLast = computed(() => current.value >= total.value - 1)
const currentMessage = computed(() => props.messages[current.value])
const travelMs = computed(() => Math.round(Math.min(750, props.stepMs * 0.5)))

const actorIndex = computed(() => new Map(props.actors.map((actor, index) => [actor.id, index])))
const actorsById = computed(() => new Map(props.actors.map((actor) => [actor.id, actor])))
const columnWidth = computed(() => width.value / Math.max(props.actors.length, 1))

function xOf(actorId: string): number {
  return columnWidth.value * ((actorIndex.value.get(actorId) ?? 0) + 0.5)
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

function colorOf(message: FlowMessage): string {
  return `rgb(var(--v-theme-${message.color ?? 'primary'}))`
}

const rows = computed<Row[]>(() =>
  props.messages.slice(0, current.value + 1).map((message, index) => {
    const y = TOP_PADDING + index * ROW_HEIGHT + LINE_OFFSET
    const x1 = xOf(message.from)
    const x2 = xOf(message.to)
    const self = message.from === message.to
    const direction: 1 | -1 = x2 >= x1 ? 1 : -1
    const start = x1 + direction * LIFELINE_GAP
    const fullEnd = x2 - direction * LIFELINE_GAP
    const end = message.lost ? (x1 + x2) / 2 : fullEnd
    const lineEnd = message.lost ? end : end - direction * (HEAD_LENGTH - 2)

    if (self) {
      const rightRoom = width.value - (x1 + SELF_LOOP_WIDTH + 8)
      const side: 1 | -1 = rightRoom >= 72 || rightRoom >= x1 ? 1 : -1
      const labelWidth = side === 1 ? rightRoom : Math.min(x1 - SELF_LOOP_WIDTH - 8, 160)
      const left = side === 1 ? x1 + SELF_LOOP_WIDTH + 8 : x1 - SELF_LOOP_WIDTH - 8 - labelWidth
      return {
        index,
        message,
        color: colorOf(message),
        y,
        self,
        start,
        end,
        lineEnd,
        direction: side,
        selfX: x1,
        label: { left, top: y - 34, width: labelWidth },
        note: { left, top: y + 2, width: labelWidth },
        align: side === 1 ? 'start' : 'end',
      }
    }

    const center = (x1 + x2) / 2
    const labelWidth = Math.max(Math.abs(x2 - x1) - 12, 96)
    const left = clamp(center - labelWidth / 2, 0, width.value - labelWidth)
    return {
      index,
      message,
      color: colorOf(message),
      y,
      self,
      start,
      end,
      lineEnd,
      direction,
      selfX: x1,
      label: { left, top: y - 38, width: labelWidth },
      note: { left, top: y + 5, width: labelWidth },
      align: 'center',
    }
  }),
)

const svgHeight = computed(() => TOP_PADDING + Math.max(rows.value.length, 1) * ROW_HEIGHT + BOTTOM_PADDING)

function arrowHead(row: Row): string {
  if (row.self) {
    const tipX = row.selfX + row.direction * LIFELINE_GAP
    const backX = tipX + row.direction * HEAD_LENGTH
    const tipY = row.y + 12
    return `${tipX},${tipY} ${backX},${tipY - 5} ${backX},${tipY + 5}`
  }
  const back = row.end - row.direction * HEAD_LENGTH
  return `${row.end},${row.y} ${back},${row.y - 5} ${back},${row.y + 5}`
}

function selfPath(row: Row): string {
  const side = row.direction
  const x = row.selfX + side * LIFELINE_GAP
  return `M ${x} ${row.y - 12} H ${row.selfX + side * SELF_LOOP_WIDTH} V ${row.y + 12} H ${x + side * (HEAD_LENGTH - 2)}`
}

function actorLabel(actorId: string): string {
  return actorsById.value.get(actorId)?.label ?? actorId
}

function animatePacket() {
  const row = rows.value[current.value]
  const element = packet.value
  if (!row || row.self || !element || reducedMotion.value) return
  const from = `translate(${row.start}px, ${row.y}px)`
  const to = `translate(${row.end}px, ${row.y}px)`
  const keyframes: Keyframe[] = row.message.lost
    ? [
        { transform: from, opacity: 1 },
        { transform: to, opacity: 1, offset: 0.8 },
        { transform: `${to} scale(1.8)`, opacity: 0 },
      ]
    : [
        { transform: from, opacity: 1 },
        { transform: to, opacity: 1, offset: 0.9 },
        { transform: to, opacity: 0 },
      ]
  element.animate(keyframes, { duration: travelMs.value, easing: 'ease-in-out', fill: 'forwards' })
}

function revealDetail() {
  const panel = detailPanel.value
  if (!panel) return
  const rect = panel.getBoundingClientRect()
  if (rect.top >= 0 && rect.bottom <= window.innerHeight) return
  panel.scrollIntoView({ block: 'nearest', behavior: reducedMotion.value ? 'auto' : 'smooth' })
}

function clearTimer() {
  if (timer !== undefined) {
    clearTimeout(timer)
    timer = undefined
  }
}

function step() {
  if (isLast.value) return
  current.value += 1
  if (isLast.value) {
    pause()
    emit('done')
  }
}

function scheduleNext() {
  clearTimer()
  timer = setTimeout(() => {
    step()
    if (playing.value) scheduleNext()
  }, props.stepMs)
}

function play() {
  if (total.value === 0) return
  if (isLast.value) current.value = -1
  playing.value = true
  step()
  if (playing.value) scheduleNext()
}

function pause() {
  playing.value = false
  clearTimer()
}

function restart() {
  pause()
  current.value = -1
}

function onStepClick() {
  pause()
  step()
}

function togglePlay() {
  if (playing.value) pause()
  else play()
}

watch(current, async (index) => {
  if (index < 0) return
  await nextTick()
  animatePacket()
  revealDetail()
})

watch(() => [props.messages, props.actors], restart)

onMounted(() => {
  reducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (stage.value) {
    width.value = stage.value.clientWidth
    resizeObserver = new ResizeObserver(([entry]) => {
      if (entry) width.value = entry.contentRect.width
    })
    resizeObserver.observe(stage.value)
  }
  if (props.autoplay) play()
})

onBeforeUnmount(() => {
  clearTimer()
  resizeObserver?.disconnect()
})
</script>

<template>
  <div class="packet-flow" :style="{ '--pf-travel': `${travelMs}ms`, '--pf-columns': props.actors.length }">
    <div class="packet-flow__controls">
      <v-btn color="primary" :prepend-icon="mdiStepForward" :disabled="isLast" @click="onStepClick">Шаг</v-btn>
      <v-btn variant="tonal" :prepend-icon="playing ? mdiPause : mdiPlay" :disabled="total === 0" @click="togglePlay">
        {{ playing ? 'Пауза' : 'Играть' }}
      </v-btn>
      <v-btn
        variant="text"
        :icon="mdiRestart"
        aria-label="Сначала"
        title="Сначала"
        :disabled="current < 0"
        @click="restart"
      />
      <span class="packet-flow__counter text-label-medium text-medium-emphasis" aria-hidden="true">
        {{ Math.max(current + 1, 0) }} / {{ total }}
      </span>
    </div>

    <div class="packet-flow__actors" aria-hidden="true">
      <div v-for="actor in props.actors" :key="actor.id" class="packet-flow__actor">
        <v-avatar class="packet-flow__avatar" color="surface-light" size="40">
          <v-icon v-if="actor.icon" :icon="actor.icon" size="22" />
          <span v-else class="text-label-large">{{ actor.label.slice(0, 1) }}</span>
        </v-avatar>
        <span class="packet-flow__actor-label text-label-large">{{ actor.label }}</span>
      </div>
    </div>

    <div ref="stage" class="packet-flow__stage" aria-hidden="true">
      <svg v-if="width > 0" class="packet-flow__svg" :width="width" :height="svgHeight" :viewBox="`0 0 ${width} ${svgHeight}`">
        <line
          v-for="actor in props.actors"
          :key="actor.id"
          class="packet-flow__lifeline"
          :x1="xOf(actor.id)"
          :x2="xOf(actor.id)"
          y1="-12"
          :y2="svgHeight"
        />
        <g
          v-for="row in rows"
          :key="row.index"
          class="packet-flow__row"
          :class="{ 'packet-flow__row--past': row.index < current }"
          :style="{ color: row.color }"
        >
          <path v-if="row.self" class="packet-flow__line pf-draw" :d="selfPath(row)" pathLength="1" />
          <line
            v-else
            class="packet-flow__line pf-draw"
            :class="{ 'packet-flow__line--lost': row.message.lost }"
            :x1="row.start"
            :x2="row.lineEnd"
            :y1="row.y"
            :y2="row.y"
            pathLength="1"
          />
          <polygon v-if="!row.message.lost" class="packet-flow__head pf-appear" :points="arrowHead(row)" />
          <g v-else class="packet-flow__drop pf-appear">
            <line :x1="row.end - 6" :x2="row.end + 6" :y1="row.y - 6" :y2="row.y + 6" />
            <line :x1="row.end - 6" :x2="row.end + 6" :y1="row.y + 6" :y2="row.y - 6" />
          </g>
        </g>
        <g v-if="currentMessage && !reducedMotion" :key="current" ref="packet" class="packet-flow__packet" :style="{ color: rows[current]?.color }">
          <circle r="7" />
        </g>
      </svg>

      <template v-for="row in rows" :key="row.index">
        <div
          class="packet-flow__label"
          :class="[`packet-flow__label--${row.align}`, { 'packet-flow__label--past': row.index < current }]"
          :style="{ left: `${row.label.left}px`, top: `${row.label.top}px`, width: `${row.label.width}px` }"
        >
          <span class="packet-flow__label-text pf-fade text-label-large" :style="{ color: row.color }">{{ row.message.label }}</span>
        </div>
        <div
          v-if="row.message.note || row.message.lost"
          class="packet-flow__note"
          :class="[`packet-flow__label--${row.align}`, { 'packet-flow__label--past': row.index < current }]"
          :style="{ left: `${row.note.left}px`, top: `${row.note.top}px`, width: `${row.note.width}px` }"
        >
          <span class="packet-flow__note-text pf-fade text-label-small">
            {{ row.message.lost ? (row.message.note ? `${row.message.note} · потерян` : 'потерян') : row.message.note }}
          </span>
        </div>
      </template>
    </div>

    <div ref="detailPanel" class="packet-flow__detail" aria-live="polite">
      <template v-if="currentMessage">
        <div class="packet-flow__detail-head text-label-large">
          <span>{{ actorLabel(currentMessage.from) }}</span>
          <v-icon :icon="mdiArrowRight" size="16" />
          <span>{{ actorLabel(currentMessage.to) }}:</span>
          <strong :style="{ color: colorOf(currentMessage) }">{{ currentMessage.label }}</strong>
          <v-chip v-if="currentMessage.lost" size="x-small" color="error" variant="tonal">потерян</v-chip>
        </div>
        <RichText v-if="currentMessage.detail" class="text-body-medium mt-1" :text="currentMessage.detail" />
      </template>
      <p v-else class="text-body-medium text-medium-emphasis">
        Нажмите «Шаг», чтобы отправить первое сообщение, или «Играть», чтобы смотреть подряд.
      </p>
    </div>
  </div>
</template>

<style scoped>
.packet-flow {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.packet-flow__controls {
  position: sticky;
  top: var(--v-layout-top, 0px);
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 8px 0;
  background: rgb(var(--v-theme-surface));
}

.packet-flow__counter {
  margin-left: auto;
  font-variant-numeric: tabular-nums;
}

.packet-flow__actors {
  display: grid;
  grid-template-columns: repeat(var(--pf-columns), minmax(0, 1fr));
}

.packet-flow__actor {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-width: 0;
  padding: 0 2px;
  text-align: center;
}

.packet-flow__actor-label {
  overflow-wrap: break-word;
  hyphens: auto;
  line-height: 1.2;
}

@media (max-width: 480px) {
  .packet-flow__actor-label {
    font-size: 0.75rem;
  }
}

.packet-flow__stage {
  position: relative;
  min-height: 88px;
}

.packet-flow__svg {
  display: block;
  overflow: visible;
}

.packet-flow__lifeline {
  stroke: rgb(var(--v-theme-on-surface));
  stroke-opacity: 0.22;
  stroke-width: 2;
  stroke-dasharray: 4 6;
}

.packet-flow__row {
  transition: opacity 300ms ease;
}

.packet-flow__row--past {
  opacity: 0.4;
}

.packet-flow__line {
  fill: none;
  stroke: currentColor;
  stroke-width: 2.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.packet-flow__line--lost {
  stroke-opacity: 0.7;
}

.packet-flow__head {
  fill: currentColor;
}

.packet-flow__drop line {
  stroke: rgb(var(--v-theme-error));
  stroke-width: 3;
  stroke-linecap: round;
}

.packet-flow__packet {
  fill: currentColor;
  stroke: rgb(var(--v-theme-surface));
  stroke-width: 2;
  opacity: 0;
}

.packet-flow__label,
.packet-flow__note {
  position: absolute;
  display: flex;
  pointer-events: none;
  transition: opacity 300ms ease;
}

.packet-flow__label {
  height: 34px;
  align-items: flex-end;
}

.packet-flow__label--center {
  justify-content: center;
  text-align: center;
}

.packet-flow__label--start {
  justify-content: flex-start;
  text-align: start;
}

.packet-flow__label--end {
  justify-content: flex-end;
  text-align: end;
}

.packet-flow__label--past {
  opacity: 0.4;
}

.packet-flow__label-text {
  padding: 0 4px;
  border-radius: 4px;
  background: rgb(var(--v-theme-surface));
  font-weight: 700;
  line-height: 1.2;
  overflow-wrap: anywhere;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  overflow: hidden;
}

.packet-flow__note-text {
  padding: 0 4px;
  border-radius: 4px;
  background: rgb(var(--v-theme-surface));
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.packet-flow__detail {
  min-height: 72px;
  padding: 12px 16px;
  border-radius: 12px;
  background: rgb(var(--v-theme-surface-light));
  scroll-margin-top: 140px;
  scroll-margin-bottom: 112px;
}

.packet-flow__detail p {
  margin: 0;
}

.packet-flow__detail-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 6px;
}

.pf-draw {
  stroke-dasharray: 1;
  animation: pf-draw var(--pf-travel) ease-in-out both;
}

.pf-appear {
  animation: pf-appear 180ms ease-out var(--pf-travel) both;
}

.pf-fade {
  animation: pf-appear 240ms ease-out both;
}

@keyframes pf-draw {
  from {
    stroke-dashoffset: 1;
  }
  to {
    stroke-dashoffset: 0;
  }
}

@keyframes pf-appear {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .pf-draw,
  .pf-appear,
  .pf-fade {
    animation: none;
  }

  .packet-flow__row,
  .packet-flow__label,
  .packet-flow__note {
    transition: none;
  }
}
</style>
