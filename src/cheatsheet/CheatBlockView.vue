<script setup lang="ts">
import RichText from '@/components/RichText.vue'
import CopyCommand from '@/lab/CopyCommand.vue'
import type { CommandOs } from '@/lab/missions'
import type { CheatBlock } from '@/cheatsheet/types'

const props = defineProps<{
  block: CheatBlock
  os: CommandOs
}>()

function commandFor(unix: string, windows: string | undefined): string | null {
  if (props.os === 'unix' || windows === undefined) return unix
  return windows || null
}
</script>

<template>
  <section class="cheat-block">
    <h3 v-if="props.block.title" class="cheat-block__title text-title-small">{{ props.block.title }}</h3>

    <ol v-if="props.block.kind === 'list' && props.block.numbered" class="cheat-steps">
      <li v-for="item in props.block.items" :key="item.name" class="cheat-steps__item">
        <router-link v-if="item.station" :to="`/station/${item.station}`" class="cheat-steps__name text-title-small">
          {{ item.name }}
        </router-link>
        <span v-else class="cheat-steps__name text-title-small">{{ item.name }}</span>
        <RichText :text="item.text" inline class="text-body-medium" />
      </li>
    </ol>

    <dl v-else-if="props.block.kind === 'list'" class="cheat-list">
      <div v-for="item in props.block.items" :key="item.name" class="cheat-list__row">
        <dt class="cheat-list__name" :class="props.block.mono ? 'cheat-list__name--mono' : 'text-body-medium font-weight-bold'">
          {{ item.name }}
        </dt>
        <dd class="cheat-list__text text-body-medium">
          <RichText :text="item.text" inline />
        </dd>
      </div>
    </dl>

    <div v-else-if="props.block.kind === 'table'" class="cheat-table__scroll">
      <table class="cheat-table text-body-medium">
        <thead>
          <tr>
            <th v-for="(column, index) in props.block.columns" :key="index" scope="col">{{ column }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in props.block.rows" :key="row[0]">
            <template v-for="(cell, index) in row" :key="index">
              <th v-if="index === 0" scope="row"><RichText :text="cell" inline /></th>
              <td v-else :data-label="props.block.columns[index]"><RichText :text="cell" inline /></td>
            </template>
          </tr>
        </tbody>
      </table>
    </div>

    <ul v-else class="cheat-commands">
      <li v-for="item in props.block.items" :key="item.title" class="cheat-commands__item">
        <div class="text-body-medium font-weight-bold">{{ item.title }}</div>
        <CopyCommand v-if="commandFor(item.unix, item.windows)" :command="commandFor(item.unix, item.windows)!" />
        <div v-else class="text-body-small text-medium-emphasis">В Windows аналога нет — запусти в WSL.</div>
        <RichText :text="item.text" inline class="text-body-small text-medium-emphasis" />
      </li>
    </ul>
  </section>
</template>

<style scoped>
.cheat-block + .cheat-block {
  margin-top: 16px;
}

.cheat-block__title {
  margin: 0 0 6px;
  font-weight: 700;
  color: rgb(var(--v-theme-secondary));
}

.cheat-steps {
  margin: 0;
  padding: 0;
  list-style: none;
  counter-reset: step;
  display: grid;
  gap: 2px;
}

.cheat-steps__item {
  counter-increment: step;
  position: relative;
  display: grid;
  gap: 1px;
  padding: 6px 0 6px 38px;
}

.cheat-steps__item::before {
  content: counter(step);
  position: absolute;
  left: 0;
  top: 6px;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 0.8rem;
  font-weight: 700;
  color: rgb(var(--v-theme-on-primary));
  background: rgb(var(--v-theme-primary));
}

.cheat-steps__item:not(:last-child)::after {
  content: '';
  position: absolute;
  left: 12px;
  top: 34px;
  bottom: -6px;
  width: 2px;
  background: color-mix(in srgb, rgb(var(--v-theme-primary)) 35%, transparent);
}

.cheat-steps__name {
  font-weight: 700;
  color: rgb(var(--v-theme-primary));
  text-decoration: none;
}

a.cheat-steps__name:hover {
  text-decoration: underline;
}

.cheat-list {
  margin: 0;
  display: grid;
}

.cheat-list__row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  column-gap: 10px;
  row-gap: 2px;
  padding: 6px 0;
  border-bottom: 1px solid color-mix(in srgb, rgb(var(--v-theme-on-surface)) 8%, transparent);
}

.cheat-list__name {
  flex: 0 1 auto;
}

.cheat-list__text {
  flex: 1 1 180px;
}

@media (min-width: 600px) {
  .cheat-list__row {
    display: grid;
    grid-template-columns: minmax(150px, 38%) minmax(0, 1fr);
    gap: 12px;
  }
}

.cheat-list__row:last-child {
  border-bottom: 0;
}

.cheat-list__name,
.cheat-list__text {
  margin: 0;
  min-width: 0;
}

.cheat-list__name--mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.875rem;
  font-weight: 600;
  color: rgb(var(--v-theme-secondary));
  overflow-wrap: anywhere;
}

.cheat-table__scroll {
  overflow-x: auto;
  max-width: 100%;
}

.cheat-table {
  width: 100%;
  min-width: 600px;
  border-collapse: collapse;
}

.cheat-table th,
.cheat-table td {
  padding: 6px 10px;
  text-align: left;
  vertical-align: top;
  border-bottom: 1px solid color-mix(in srgb, rgb(var(--v-theme-on-surface)) 10%, transparent);
}

.cheat-table thead th {
  font-weight: 700;
  white-space: nowrap;
  color: rgb(var(--v-theme-secondary));
}

.cheat-table :deep(.rich-text__code) {
  overflow-wrap: normal;
}

.cheat-table tbody th {
  position: sticky;
  left: 0;
  z-index: 1;
  font-weight: 600;
  background: rgb(var(--v-theme-surface));
}

.cheat-commands {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 14px;
}

.cheat-commands__item {
  display: grid;
  gap: 4px;
}

@media (max-width: 599px) {
  .cheat-table {
    min-width: 0;
  }

  .cheat-table thead {
    display: none;
  }

  .cheat-table tr {
    display: block;
    padding: 8px 0;
    border-bottom: 1px solid color-mix(in srgb, rgb(var(--v-theme-on-surface)) 10%, transparent);
  }

  .cheat-table tbody th,
  .cheat-table td {
    display: block;
    position: static;
    padding: 1px 0;
    border: 0;
    background: none;
  }

  .cheat-table tbody th {
    margin-bottom: 2px;
    color: rgb(var(--v-theme-secondary));
  }

  .cheat-table td::before {
    content: attr(data-label) ': ';
    color: color-mix(in srgb, rgb(var(--v-theme-on-surface)) calc(var(--v-medium-emphasis-opacity) * 100%), transparent);
  }
}

@media print {
  .cheat-table {
    min-width: 0;
  }

  .cheat-table tbody th {
    position: static;
  }
}
</style>
