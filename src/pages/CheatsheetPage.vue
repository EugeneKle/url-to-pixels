<script setup lang="ts">
import { mdiNoteTextOutline } from '@mdi/js'
</script>

<template>
  <div class="app-content">
    <v-empty-state :icon="mdiNoteTextOutline" headline="Шпаргалка" text="Здесь появится короткая выжимка всего курса на одном экране.">
      <template #actions>
        <v-chip color="primary" variant="tonal">скоро</v-chip>
      </template>
    </v-empty-state>
  </div>
</template>
