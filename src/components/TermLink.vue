<script setup lang="ts">
import { shallowRef } from 'vue'
import type { GlossaryTerm } from '@/glossary'

const props = defineProps<{
  term: GlossaryTerm
  text?: string
}>()

const open = shallowRef(false)
</script>

<template>
  <v-menu v-model="open" location="top" :close-on-content-click="false" max-width="320">
    <template #activator="{ props: activatorProps }">
      <button type="button" class="term-link" v-bind="activatorProps">{{ props.text ?? props.term.term }}</button>
    </template>
    <v-card class="pa-4" color="surface-bright" elevation="3">
      <div class="text-title-medium mb-1">{{ props.term.term }}</div>
      <div class="text-body-medium">{{ props.term.short }}</div>
      <router-link
        class="term-link__more text-body-small mt-2 d-inline-block"
        :to="{ path: '/glossary', query: { term: props.term.id } }"
        @click="open = false"
      >
        Открыть в словаре
      </router-link>
    </v-card>
  </v-menu>
</template>

<style scoped>
.term-link {
  display: inline;
  padding: 0;
  margin: 0;
  border: 0;
  background: none;
  font: inherit;
  color: inherit;
  cursor: help;
  text-decoration: underline dotted;
  text-decoration-color: rgb(var(--v-theme-primary));
  text-decoration-thickness: 2px;
  text-underline-offset: 3px;
}

.term-link:hover {
  color: rgb(var(--v-theme-primary));
}

.term-link:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
  border-radius: 2px;
}

.term-link__more {
  color: rgb(var(--v-theme-primary));
}
</style>
