<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { mdiArrowCollapseVertical, mdiArrowExpandVertical, mdiMagnify, mdiPrinterOutline } from '@mdi/js'
import RichText from '@/components/RichText.vue'
import CheatBlockView from '@/cheatsheet/CheatBlockView.vue'
import { blockSize, filterSection, sections } from '@/cheatsheet'
import StationLink from '@/lab/StationLink.vue'
import { detectOs, type CommandOs } from '@/lab/missions'

const route = useRoute()

const initialQuery = typeof route.query.q === 'string' ? route.query.q : ''
const query = shallowRef(initialQuery)
const os = shallowRef<CommandOs>(detectOs())
const open = shallowRef<string[]>(route.query.open === 'all' || initialQuery ? sections.map((section) => section.id) : ['journey'])

const visible = computed(() =>
  sections.map((section) => filterSection(section, query.value ?? '')).filter((section) => section !== null),
)

const hasQuery = computed(() => Boolean(query.value?.trim()))

const matchCount = computed(() =>
  visible.value.reduce((sum, section) => sum + section.blocks.reduce((inner, block) => inner + blockSize(block), 0), 0),
)

watch(query, (value) => {
  if (value?.trim()) open.value = visible.value.map((section) => section.id)
})

function expandAll() {
  open.value = sections.map((section) => section.id)
}

function collapseAll() {
  open.value = []
}

function print() {
  expandAll()
  // let the panels render before the print dialog freezes the page
  setTimeout(() => window.print(), 300)
}
</script>

<template>
  <div class="app-content cheatsheet-page">
    <h1 class="text-headline-medium font-weight-bold">Шпаргалка</h1>
    <p class="cheatsheet-page__intro text-body-large text-medium-emphasis">Весь курс коротко. Начни печатать — останется только нужное.</p>

    <div class="cheatsheet-page__search">
      <v-text-field
        v-model="query"
        label="Найти: порт, заголовок, код, команду…"
        :prepend-inner-icon="mdiMagnify"
        variant="solo-filled"
        flat
        clearable
        hide-details
        autocomplete="off"
        spellcheck="false"
      />
    </div>

    <div class="cheatsheet-page__toolbar">
      <span class="text-body-small text-medium-emphasis" aria-live="polite">
        {{ hasQuery ? `Найдено строк: ${matchCount}` : `Разделов: ${sections.length}` }}
      </span>
      <v-spacer />
      <v-btn size="small" variant="text" :prepend-icon="mdiArrowExpandVertical" @click="expandAll">Развернуть всё</v-btn>
      <v-btn size="small" variant="text" :prepend-icon="mdiArrowCollapseVertical" @click="collapseAll">Свернуть</v-btn>
      <v-btn size="small" variant="text" :prepend-icon="mdiPrinterOutline" @click="print">Печать</v-btn>
    </div>

    <v-empty-state
      v-if="visible.length === 0"
      :icon="mdiMagnify"
      headline="Ничего не нашлось"
      text="Попробуй другое слово или часть слова: «443», «cache», «редирект»."
    />

    <v-expansion-panels v-model="open" multiple class="cheatsheet-page__panels">
      <v-expansion-panel
        v-for="section in visible"
        :key="section.id"
        :value="section.id"
        class="cheatsheet-page__panel"
        rounded="xl"
      >
        <v-expansion-panel-title class="cheatsheet-page__title">
          <div class="cheatsheet-page__head">
            <v-icon :icon="section.icon" :color="section.color" size="22" />
            <div class="cheatsheet-page__head-text">
              <h2 class="text-title-medium font-weight-bold">{{ section.title }}</h2>
              <RichText v-if="section.summary" :text="section.summary" inline class="text-body-small text-medium-emphasis" />
            </div>
          </div>
        </v-expansion-panel-title>
        <v-expansion-panel-text eager>
          <div v-if="section.blocks.some((block) => block.kind === 'commands')" class="cheatsheet-page__os">
            <v-btn-toggle v-model="os" mandatory density="compact" variant="outlined" divided color="primary" aria-label="Операционная система">
              <v-btn value="unix" size="small">Linux / macOS</v-btn>
              <v-btn value="windows" size="small">Windows</v-btn>
            </v-btn-toggle>
          </div>
          <CheatBlockView v-for="(block, index) in section.blocks" :key="index" :block="block" :os="os" />
          <RichText v-if="section.note" :text="section.note" class="cheatsheet-page__note text-body-small" />
          <div v-if="section.stations?.length" class="cheatsheet-page__stations">
            <StationLink v-for="station in section.stations" :id="station" :key="station" />
          </div>
        </v-expansion-panel-text>
      </v-expansion-panel>
    </v-expansion-panels>
  </div>
</template>

<style scoped>
.cheatsheet-page__intro {
  margin: 8px 0 16px;
}

.cheatsheet-page__search {
  position: sticky;
  top: calc(var(--v-layout-top, 64px) + 8px);
  z-index: 2;
  border-radius: 12px;
  box-shadow: 0 0 0 8px rgb(var(--v-theme-background));
  background: rgb(var(--v-theme-background));
}

.cheatsheet-page__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  margin: 12px 0;
}

.cheatsheet-page__panels {
  gap: 8px;
}

.cheatsheet-page__panel::after {
  display: none;
}

.cheatsheet-page__head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  min-width: 0;
}

.cheatsheet-page__head-text {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.cheatsheet-page__head-text h2 {
  margin: 0;
}

.cheatsheet-page__os {
  margin-bottom: 12px;
}

.cheatsheet-page__note {
  margin-top: 12px;
  padding: 8px 12px;
  border-radius: 10px;
  background: color-mix(in srgb, rgb(var(--v-theme-secondary)) 10%, transparent);
}

.cheatsheet-page__stations {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;
}

@media (max-width: 599px) {
  .cheatsheet-page__title {
    padding: 12px 14px;
  }

  .cheatsheet-page__panel :deep(.v-expansion-panel-text__wrapper) {
    padding: 4px 14px 14px;
  }
}
</style>

<style>
@media print {
  body:has(.cheatsheet-page) .v-app-bar,
  body:has(.cheatsheet-page) .v-bottom-navigation,
  .cheatsheet-page__search,
  .cheatsheet-page__toolbar,
  .cheatsheet-page__os,
  .cheatsheet-page__intro,
  .cheatsheet-page .v-expansion-panel-title__icon {
    display: none !important;
  }

  body:has(.cheatsheet-page) .v-main {
    padding: 0 !important;
  }

  .cheatsheet-page {
    max-width: none;
    padding: 0;
  }

  .cheatsheet-page .v-expansion-panel-text {
    display: block !important;
  }

  /* paper is white whatever the theme: dark-theme text would vanish */
  html:has(.cheatsheet-page) {
    color-scheme: light;
    background: #fff !important;
  }

  body:has(.cheatsheet-page),
  body:has(.cheatsheet-page) .v-application,
  .cheatsheet-page,
  .cheatsheet-page * {
    color: #000 !important;
    background: transparent !important;
  }

  .cheatsheet-page .v-expansion-panel {
    box-shadow: none;
    border: 1px solid #bbb;
  }

  .cheatsheet-page .v-expansion-panel-title {
    break-after: avoid;
    min-height: 0;
  }

  .cheatsheet-page .cheat-list__row,
  .cheatsheet-page tr {
    break-inside: avoid;
  }

  .cheatsheet-page__stations {
    display: none !important;
  }
}
</style>
