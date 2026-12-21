<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { mdiArrowCollapseAll, mdiArrowExpandAll, mdiRouterNetwork, mdiUndoVariant } from '@mdi/js'
import RichText from '@/components/RichText.vue'
import MatryoshkaBox from './MatryoshkaBox.vue'
import { buildLayers, HTTP_TEXT, type Layer } from './layers'

const depth = shallowRef(1)
const routed = shallowRef(false)
const selectedId = shallowRef<Layer['id']>('http')

const allLayers = computed(() => buildLayers(routed.value))
const visible = computed(() => allLayers.value.slice(0, depth.value))
const outerFirst = computed(() => [...visible.value].reverse())
const nextLayer = computed(() => allLayers.value[depth.value])
const selected = computed(() => visible.value.find((layer) => layer.id === selectedId.value) ?? visible.value.at(-1))
const payloadBytes = computed(() => allLayers.value[0]?.bytes ?? 0)
const totalBytes = computed(() => visible.value.reduce((sum, layer) => sum + layer.bytes, 0))
const onWire = computed(() => depth.value === allLayers.value.length)

function wrap() {
  if (!nextLayer.value) return
  depth.value += 1
  selectedId.value = visible.value.at(-1)?.id ?? 'http'
}

function unwrap() {
  if (depth.value <= 1) return
  depth.value -= 1
  routed.value = false
  selectedId.value = visible.value.at(-1)?.id ?? 'http'
}

function toggleRouter() {
  routed.value = !routed.value
}
</script>

<template>
  <div class="encap">
    <div class="encap__controls">
      <v-btn color="primary" :prepend-icon="mdiArrowCollapseAll" :disabled="!nextLayer" @click="wrap">
        {{ nextLayer ? `Завернуть в ${nextLayer.id === 'frame' ? 'кадр' : nextLayer.id.toUpperCase()}` : 'Всё завёрнуто' }}
      </v-btn>
      <v-btn variant="tonal" :prepend-icon="mdiArrowExpandAll" :disabled="depth <= 1" @click="unwrap">Развернуть</v-btn>
    </div>

    <MatryoshkaBox :layers="outerFirst" :selected="selected?.id ?? ''" :payload="HTTP_TEXT" />

    <div class="encap__tabs" role="group" aria-label="Какой заголовок показать">
      <v-btn
        v-for="layer in outerFirst"
        :key="layer.id"
        size="small"
        :color="layer.color"
        :variant="selected?.id === layer.id ? 'flat' : 'tonal'"
        :aria-pressed="selected?.id === layer.id"
        @click="selectedId = layer.id"
      >
        {{ layer.name }}
      </v-btn>
    </div>

    <section v-if="selected" class="encap__detail" :style="{ '--encap-color': `var(--v-theme-${selected.color})` }" aria-live="polite">
      <header class="encap__detail-head">
        <span class="text-title-small">{{ selected.name }}</span>
        <span class="text-label-medium text-medium-emphasis">слой: {{ selected.level }}</span>
      </header>
      <ul class="encap__fields text-body-medium">
        <li v-for="field in selected.fields" :key="field"><RichText :text="field" inline /></li>
      </ul>
      <p class="encap__line text-body-medium">
        <strong>Размер:</strong> {{ selected.id === 'http' ? '' : '+' }}{{ selected.bytes }} байт<span v-if="selected.bytesNote" class="text-medium-emphasis"> ({{ selected.bytesNote }})</span>
      </p>
      <p class="encap__line text-body-medium"><strong>Кто читает:</strong> <RichText :text="selected.reader" inline /></p>
    </section>

    <p class="encap__total text-body-medium">
      Всего {{ totalBytes }} байт, из них полезных — {{ payloadBytes }}.
      <template v-if="!onWire">Пока это не может уйти в сеть: нет кадра для провода или Wi-Fi.</template>
    </p>

    <div v-if="onWire" class="encap__router">
      <v-btn variant="tonal" :prepend-icon="routed ? mdiUndoVariant : mdiRouterNetwork" @click="toggleRouter">
        {{ routed ? 'Вернуть на ноутбук' : 'Пройти домашний роутер' }}
      </v-btn>
      <span v-if="routed" class="text-body-small text-medium-emphasis">
        Кадр новый, в IP поменялись «Откуда» и TTL, порт TCP мог смениться из-за NAT. HTTP никто не трогал.
      </span>
    </div>
  </div>
</template>

<style scoped>
.encap {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.encap__controls,
.encap__tabs,
.encap__router {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.encap__detail {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 16px;
  border-radius: 12px;
  border-left: 4px solid rgb(var(--encap-color));
  background: rgb(var(--v-theme-surface-light));
}

.encap__detail-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 10px;
}

.encap__fields {
  margin: 0;
  padding-left: 20px;
}

.encap__line,
.encap__total {
  margin: 0;
}
</style>
