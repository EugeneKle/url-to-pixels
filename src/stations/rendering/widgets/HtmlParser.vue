<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { mdiPauseCircle, mdiRestart, mdiStepBackward, mdiStepForward } from '@mdi/js'
import RichText from '@/components/RichText.vue'
import {
  domAt,
  htmlLines,
  parserFrames,
  resourceFiles,
  type ParserState,
  type RenderState,
  type ResourceId,
  type ResourceState,
} from './parser'

const index = shallowRef(0)

const frame = computed(() => parserFrames[index.value]!)
const dom = computed(() => domAt(index.value))
const added = computed(() => new Set(frame.value.add.map((node) => node.id)))
const isLast = computed(() => index.value >= parserFrames.length - 1)

const parserLabels: Record<ParserState, { text: string; color: string }> = {
  running: { text: 'читает', color: 'success' },
  blocked: { text: 'стоит', color: 'error' },
  done: { text: 'закончил', color: 'info' },
}

const renderLabels: Record<RenderState, { text: string; color: string }> = {
  nothing: { text: 'рисовать нечего', color: 'default' },
  blocked: { text: 'ждёт CSS', color: 'warning' },
  allowed: { text: 'можно рисовать', color: 'success' },
  painted: { text: 'кадр на экране', color: 'success' },
}

const resourceLabels: Record<ResourceState, { text: string; color: string }> = {
  idle: { text: 'ещё не найден', color: 'default' },
  loading: { text: 'качается', color: 'info' },
  waiting: { text: 'скачан, ждёт CSS', color: 'warning' },
  done: { text: 'готов', color: 'success' },
  executed: { text: 'выполнен', color: 'success' },
}

const resourceIds: ResourceId[] = ['css', 'js', 'img']

function step(delta: number) {
  index.value = Math.min(Math.max(index.value + delta, 0), parserFrames.length - 1)
}
</script>

<template>
  <div class="html-parser">
    <div class="html-parser__controls">
      <v-btn
        :icon="mdiStepBackward"
        variant="tonal"
        size="small"
        aria-label="Шаг назад"
        :disabled="index === 0"
        @click="step(-1)"
      />
      <v-btn color="primary" :prepend-icon="mdiStepForward" :disabled="isLast" @click="step(1)">Шаг</v-btn>
      <v-btn :icon="mdiRestart" variant="text" size="small" aria-label="Сначала" :disabled="index === 0" @click="index = 0" />
      <span class="html-parser__counter text-label-medium text-medium-emphasis">{{ index + 1 }} / {{ parserFrames.length }}</span>
    </div>

    <div class="html-parser__explain text-body-medium" aria-live="polite">
      <RichText :text="frame.text" />
    </div>

    <ul class="html-parser__net" aria-label="Сеть">
      <li v-for="id in resourceIds" :key="id" class="html-parser__resource">
        <code>{{ resourceFiles[id] }}</code>
        <v-chip size="x-small" variant="tonal" :color="resourceLabels[frame.resources[id]].color">
          {{ resourceLabels[frame.resources[id]].text }}
        </v-chip>
      </li>
    </ul>

    <div class="html-parser__panels">
      <section class="html-parser__panel" aria-label="HTML-документ">
        <div class="html-parser__head">
          <h3 class="html-parser__heading text-label-large">index.html</h3>
          <v-chip size="x-small" variant="tonal" :color="parserLabels[frame.parser].color">
            парсер {{ parserLabels[frame.parser].text }}
          </v-chip>
        </div>
        <ol class="html-parser__code">
          <li
            v-for="(line, lineIndex) in htmlLines"
            :key="lineIndex"
            class="html-parser__line"
            :class="{
              'html-parser__line--current': lineIndex === frame.line,
              'html-parser__line--blocked': lineIndex === frame.line && frame.parser === 'blocked',
              'html-parser__line--ahead': lineIndex > frame.line,
            }"
            :aria-current="lineIndex === frame.line ? 'step' : undefined"
          >
            <code>{{ line }}</code>
            <v-icon
              v-if="lineIndex === frame.line && frame.parser === 'blocked'"
              class="html-parser__pause"
              :icon="mdiPauseCircle"
              size="16"
              color="error"
            />
          </li>
        </ol>
      </section>

      <section class="html-parser__panel" aria-label="Дерево DOM">
        <div class="html-parser__head">
          <h3 class="html-parser__heading text-label-large">DOM</h3>
          <v-chip size="x-small" variant="tonal" :color="renderLabels[frame.render].color">
            рендер: {{ renderLabels[frame.render].text }}
          </v-chip>
          <v-chip v-if="frame.event" size="x-small" variant="flat" color="phase-render">{{ frame.event }}</v-chip>
        </div>
        <ul class="html-parser__tree">
          <li
            v-for="node in dom"
            :key="node.id"
            class="html-parser__node"
            :class="{ 'html-parser__node--new': added.has(node.id), 'html-parser__node--text': node.text }"
            :style="{ paddingLeft: `${node.depth * 14 + 6}px` }"
          >
            {{ node.text ? `"${node.label}"` : node.label }}
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<style scoped>
.html-parser {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.html-parser__controls,
.html-parser__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.html-parser__counter {
  margin-left: auto;
  font-variant-numeric: tabular-nums;
}

.html-parser__panels {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
  gap: 10px;
}

.html-parser__panel {
  min-width: 0;
  border-radius: 12px;
  padding: 8px 0;
  background: rgb(var(--v-theme-surface-light));
}

.html-parser__head {
  gap: 6px;
  margin-bottom: 4px;
  padding-inline: 10px;
}

.html-parser__heading {
  margin: 0;
  color: rgb(var(--v-theme-phase-render));
}

.html-parser__code,
.html-parser__tree,
.html-parser__net {
  margin: 0;
  padding: 0;
  list-style: none;
}

.html-parser__code {
  overflow-x: auto;
}

.html-parser__line {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 1px 10px;
  border-left: 3px solid transparent;
  white-space: pre;
  font-size: 12px;
  line-height: 1.5;
}

.html-parser__line code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.html-parser__line--ahead {
  opacity: 0.38;
}

.html-parser__line--current {
  border-left-color: rgb(var(--v-theme-phase-render));
  background: color-mix(in srgb, rgb(var(--v-theme-phase-render)) 16%, transparent);
}

.html-parser__line--blocked {
  border-left-color: rgb(var(--v-theme-error));
  background: color-mix(in srgb, rgb(var(--v-theme-error)) 16%, transparent);
}

.html-parser__pause {
  flex: none;
}

.html-parser__node {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  line-height: 1.6;
  padding-right: 6px;
  overflow-wrap: anywhere;
}

.html-parser__node--text {
  color: rgb(var(--v-theme-secondary));
}

.html-parser__node--new {
  background: color-mix(in srgb, rgb(var(--v-theme-phase-render)) 22%, transparent);
  animation: html-parser-pop 400ms ease;
}

.html-parser__net {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 14px;
}

.html-parser__resource {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}

.html-parser__explain {
  min-height: 4.5em;
  padding: 10px 12px;
  border-radius: 12px;
  background: color-mix(in srgb, rgb(var(--v-theme-phase-render)) 10%, transparent);
}

@keyframes html-parser-pop {
  from {
    transform: translateX(-6px);
    opacity: 0;
  }
}

@media (max-width: 599px) {
  .html-parser__panels {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .html-parser__node--new {
    animation: none;
  }
}
</style>
