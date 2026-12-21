<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { mdiEyeOffOutline } from '@mdi/js'
import RichText from '@/components/RichText.vue'
import {
  buildRenderTree,
  depthOf,
  domElements,
  initialVisibility,
  nextVisibility,
  type Visibility,
} from './renderTree'

const styles = shallowRef<Record<string, Visibility>>(initialVisibility())
const lastChanged = shallowRef<{ label: string; value: Visibility } | null>(null)

const renderTree = computed(() => buildRenderTree(styles.value))
const inTree = computed(() => new Set(renderTree.value.map((node) => node.id)))
const toggles = computed(() => domElements.filter((el) => el.toggle))
const domCount = computed(() => renderTree.value.filter((node) => !node.pseudo).length)
const pseudoCount = computed(() => renderTree.value.length - domCount.value)

const valueLabels: Record<Visibility, string> = {
  shown: 'обычный',
  'display-none': 'display: none',
  'visibility-hidden': 'visibility: hidden',
}

const feedback = computed(() => {
  const last = lastChanged.value
  if (!last) {
    return '`head` и `script` браузер прячет сам: у них `display: none` в стилях по умолчанию. А `h1::before` наоборот — его нет в DOM, но в render tree он есть.'
  }
  if (last.value === 'display-none') {
    return `\`${last.label}\` с \`display: none\` выпал из render tree **вместе с детьми**: ни места, ни пикселей. В DOM он остался.`
  }
  if (last.value === 'visibility-hidden') {
    return `\`${last.label}\` с \`visibility: hidden\` **остался** в render tree: место под него считается, просто не рисуется. Дети тоже стали невидимыми.`
  }
  return `\`${last.label}\` снова виден и снова в render tree.`
})

function cycle(id: string, label: string) {
  const value = nextVisibility(styles.value[id] ?? 'shown')
  styles.value = { ...styles.value, [id]: value }
  lastChanged.value = { label, value }
}
</script>

<template>
  <div class="render-tree">
    <div class="render-tree__toggles" role="group" aria-label="Стили элементов">
      <v-btn
        v-for="el in toggles"
        :key="el.id"
        class="render-tree__toggle"
        variant="outlined"
        :color="styles[el.id] === 'shown' ? undefined : 'phase-render'"
        size="small"
        @click="cycle(el.id, el.label)"
      >
        <code>{{ el.label }}</code>
        <span class="render-tree__toggle-value">{{ valueLabels[styles[el.id] ?? 'shown'] }}</span>
      </v-btn>
    </div>

    <div class="render-tree__panels">
      <section class="render-tree__panel" aria-label="DOM">
        <h3 class="render-tree__heading text-label-large">DOM</h3>
        <ul class="render-tree__list">
          <li
            v-for="el in domElements"
            :key="el.id"
            class="render-tree__node"
            :class="{ 'render-tree__node--out': !inTree.has(el.id) }"
            :style="{ paddingLeft: `${depthOf(el.id) * 12 + 8}px` }"
          >
            {{ el.label }}
            <span v-if="!inTree.has(el.id)" class="visually-hidden">(нет в render tree)</span>
          </li>
        </ul>
      </section>

      <section class="render-tree__panel" aria-label="Render tree">
        <h3 class="render-tree__heading text-label-large">Render tree</h3>
        <ul class="render-tree__list">
          <li
            v-for="node in renderTree"
            :key="node.id"
            class="render-tree__node render-tree__node--in"
            :class="{ 'render-tree__node--invisible': node.invisible, 'render-tree__node--pseudo': node.pseudo }"
            :style="{ paddingLeft: `${node.depth * 12 + 8}px` }"
          >
            {{ node.label }}
            <v-icon v-if="node.invisible" :icon="mdiEyeOffOutline" size="14" aria-label="невидим, но занимает место" />
          </li>
        </ul>
      </section>
    </div>

    <p class="render-tree__count text-body-small text-medium-emphasis">
      В render tree {{ domCount }} из {{ domElements.length }} элементов DOM<template v-if="pseudoCount"> + псевдоэлемент</template>. Текстовые узлы для краткости не показаны.
    </p>

    <div class="render-tree__feedback text-body-medium" aria-live="polite">
      <RichText :text="feedback" />
    </div>
  </div>
</template>

<style scoped>
.render-tree {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.render-tree__toggles {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.render-tree__toggle code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-weight: 600;
}

.render-tree__toggle-value {
  margin-left: 6px;
  font-size: 12px;
}

.render-tree__panels {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.render-tree__panel {
  min-width: 0;
  padding: 8px 0;
  border-radius: 12px;
  background: rgb(var(--v-theme-surface-light));
}

.render-tree__heading {
  margin: 0 0 4px;
  padding-inline: 10px;
  color: rgb(var(--v-theme-phase-render));
}

.render-tree__list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.render-tree__node {
  display: flex;
  align-items: center;
  gap: 4px;
  padding-right: 6px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  line-height: 1.7;
  overflow-wrap: anywhere;
}

.render-tree__node--out {
  opacity: 0.4;
  text-decoration: line-through;
}

.render-tree__node--invisible {
  font-style: italic;
  opacity: 0.6;
}

.render-tree__node--pseudo {
  color: rgb(var(--v-theme-secondary));
}

.render-tree__count {
  margin: 0;
}

.render-tree__feedback {
  min-height: 4.5em;
  padding: 10px 12px;
  border-radius: 12px;
  background: color-mix(in srgb, rgb(var(--v-theme-phase-render)) 10%, transparent);
}
</style>
