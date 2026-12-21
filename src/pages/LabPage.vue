<script setup lang="ts">
import { mdiFlaskOutline } from '@mdi/js'
</script>

<template>
  <div class="app-content">
    <v-empty-state :icon="mdiFlaskOutline" headline="Лаборатория" text="Здесь появятся песочницы, где можно самому собрать запрос, посмотреть заголовки и поиграть с сетью.">
      <template #actions>
        <v-chip color="primary" variant="tonal">скоро</v-chip>
      </template>
    </v-empty-state>
  </div>
</template>
