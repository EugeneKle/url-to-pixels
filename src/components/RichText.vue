<script setup lang="ts">
import { computed, h, inject, type FunctionalComponent, type VNodeChild } from 'vue'
import TermLink from '@/components/TermLink.vue'
import { glossaryKey } from '@/glossary'
import { parseRichText, type InlineNode } from '@/utils/parseRichText'

const props = defineProps<{
  text: string
  /** render as a single <span> (for buttons, list items, headings) */
  inline?: boolean
  /** show [[term]] as plain text, e.g. inside a button where a nested popup button would swallow the click */
  plainTerms?: boolean
}>()

const glossary = inject(glossaryKey, new Map())
const warnedIds = new Set<string>()

const paragraphs = computed(() => parseRichText(props.text))

function renderNode(node: InlineNode): VNodeChild {
  switch (node.type) {
    case 'text':
      return node.text
    case 'code':
      return h('code', { class: 'rich-text__code' }, node.text)
    case 'bold':
      return h('strong', node.children.map(renderNode))
    case 'break':
      return h('br')
    case 'term': {
      if (props.plainTerms) return node.text ?? glossary.get(node.id)?.term ?? node.id
      const term = glossary.get(node.id)
      if (!term) {
        if (import.meta.env.DEV && !warnedIds.has(node.id)) {
          warnedIds.add(node.id)
          console.warn(`[RichText] unknown term id "${node.id}"`)
        }
        return node.text ?? node.id
      }
      return h(TermLink, { term, text: node.text })
    }
  }
}

const Inline: FunctionalComponent<{ nodes: InlineNode[] }> = (inlineProps) => inlineProps.nodes.map(renderNode)
</script>

<template>
  <span v-if="props.inline" class="rich-text rich-text--inline">
    <template v-for="(paragraph, index) in paragraphs" :key="index">
      <br v-if="index > 0" />
      <Inline :nodes="paragraph" />
    </template>
  </span>
  <div v-else class="rich-text">
    <p v-for="(paragraph, index) in paragraphs" :key="index">
      <Inline :nodes="paragraph" />
    </p>
  </div>
</template>

<style scoped>
.rich-text p {
  margin: 0;
}

.rich-text p + p {
  margin-top: 0.75em;
}

.rich-text :deep(.rich-text__code) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.9em;
  padding: 0.1em 0.35em;
  border-radius: 4px;
  background: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 10%, transparent);
  overflow-wrap: anywhere;
}
</style>
