<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import RichText from '@/components/RichText.vue'
import { scriptTimeline, TIMELINE_SCALE, type ScriptMode, type Segment } from './scriptTimeline'

const modes: { id: ScriptMode; label: string }[] = [
  { id: 'plain', label: 'обычный' },
  { id: 'async', label: 'async' },
  { id: 'defer', label: 'defer' },
  { id: 'module', label: 'module' },
]

const mode = shallowRef<ScriptMode>('plain')
const timeline = computed(() => scriptTimeline(mode.value))

function percent(value: number): string {
  return `${(value / TIMELINE_SCALE) * 100}%`
}

function segmentStyle(segment: Segment) {
  return { left: percent(segment.start), width: percent(segment.end - segment.start) }
}

const dclLeft = computed(() => percent(timeline.value.dcl))
const dclAlignEnd = computed(() => timeline.value.dcl / TIMELINE_SCALE > 0.7)

const segmentNames: Record<Segment['kind'], string> = {
  parse: 'разбор',
  wait: 'парсер ждёт',
  download: 'скачивание',
  exec: 'выполнение',
}
</script>

<template>
  <div class="script-timeline">
    <div class="script-timeline__modes" role="group" aria-label="Как подключён скрипт">
      <v-btn
        v-for="item in modes"
        :key="item.id"
        :variant="mode === item.id ? 'flat' : 'outlined'"
        :color="mode === item.id ? 'phase-render' : undefined"
        :aria-pressed="mode === item.id"
        size="small"
        @click="mode = item.id"
      >
        {{ item.label }}
      </v-btn>
    </div>

    <code class="script-timeline__tag">{{ timeline.tag }}</code>

    <div class="script-timeline__chart">
      <div class="script-timeline__row script-timeline__row--head" aria-hidden="true">
        <span />
        <div class="script-timeline__track script-timeline__track--head">
          <span
            class="script-timeline__dcl-label text-label-small"
            :class="{ 'script-timeline__dcl-label--end': dclAlignEnd }"
            :style="{ left: dclLeft }"
          >
            DOMContentLoaded
          </span>
        </div>
      </div>
      <div v-for="row in timeline.rows" :key="row.id" class="script-timeline__row">
        <span class="script-timeline__label text-label-medium">{{ row.label }}</span>
        <div class="script-timeline__track">
          <div
            v-for="(segment, segmentIndex) in row.segments"
            :key="segmentIndex"
            class="script-timeline__segment text-label-small"
            :class="`script-timeline__segment--${segment.kind}`"
            :style="segmentStyle(segment)"
            :title="segmentNames[segment.kind]"
          >
            <span v-if="segment.label" class="script-timeline__segment-label">{{ segment.label }}</span>
          </div>
          <div class="script-timeline__dcl" :style="{ left: dclLeft }" />
        </div>
      </div>
      <div class="script-timeline__row" aria-hidden="true">
        <span />
        <span class="script-timeline__axis text-label-small text-medium-emphasis">время →</span>
      </div>
    </div>

    <p class="visually-hidden" aria-live="polite">
      Режим {{ modes.find((item) => item.id === mode)?.label }}: DOMContentLoaded на отметке {{ timeline.dcl }} из {{ TIMELINE_SCALE }}.
    </p>

    <div class="script-timeline__note text-body-medium">
      <RichText :text="timeline.note" />
    </div>
  </div>
</template>

<style scoped>
.script-timeline {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.script-timeline__modes {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.script-timeline__tag {
  align-self: flex-start;
  max-width: 100%;
  padding: 4px 8px;
  border-radius: 6px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 13px;
  background: rgb(var(--v-theme-surface-light));
  overflow-wrap: anywhere;
}

.script-timeline__chart {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.script-timeline__row {
  display: grid;
  grid-template-columns: 92px minmax(0, 1fr);
  align-items: center;
  gap: 8px;
}

.script-timeline__track {
  position: relative;
  height: 26px;
  border-radius: 6px;
  background: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 6%, transparent);
}

.script-timeline__track--head {
  height: 18px;
  background: none;
}

.script-timeline__segment {
  position: absolute;
  top: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: 6px;
  color: rgb(var(--v-theme-on-surface));
  white-space: nowrap;
  transition:
    left 300ms ease,
    width 300ms ease;
}

.script-timeline__segment--parse {
  background: rgb(var(--v-theme-phase-render));
}

.script-timeline__segment--download {
  background: rgb(var(--v-theme-info));
  box-shadow: inset -1px 0 0 rgb(var(--v-theme-surface));
}

.script-timeline__segment--exec {
  background: rgb(var(--v-theme-warning));
}

.script-timeline__segment--wait {
  background: repeating-linear-gradient(
    135deg,
    color-mix(in srgb, rgb(var(--v-theme-error)) 45%, transparent) 0 6px,
    transparent 6px 12px
  );
  border: 1px dashed rgb(var(--v-theme-error));
}

.script-timeline__segment--parse,
.script-timeline__segment--download,
.script-timeline__segment--exec {
  color: rgb(var(--v-theme-on-primary));
}

.script-timeline__segment-label {
  padding-inline: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.script-timeline__segment--wait .script-timeline__segment-label {
  color: rgb(var(--v-theme-on-surface));
}

.script-timeline__dcl {
  position: absolute;
  top: -4px;
  bottom: -4px;
  width: 2px;
  margin-left: -1px;
  background: rgb(var(--v-theme-success));
  transition: left 300ms ease;
}

.script-timeline__dcl-label {
  position: absolute;
  bottom: 0;
  transform: translateX(-50%);
  color: rgb(var(--v-theme-success));
  font-weight: 600;
  white-space: nowrap;
  transition: left 300ms ease;
}

.script-timeline__dcl-label--end {
  transform: translateX(-100%);
}

.script-timeline__axis {
  text-align: right;
}

.script-timeline__note {
  min-height: 4.5em;
  padding: 10px 12px;
  border-radius: 12px;
  background: color-mix(in srgb, rgb(var(--v-theme-phase-render)) 10%, transparent);
}

@media (prefers-reduced-motion: reduce) {
  .script-timeline__segment,
  .script-timeline__dcl,
  .script-timeline__dcl-label {
    transition: none;
  }
}
</style>
