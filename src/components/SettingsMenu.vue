<script setup lang="ts">
import { shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import { mdiDeleteOutline, mdiDotsVertical } from '@mdi/js'
import { useProgress } from '@/composables/useProgress'

const { reset } = useProgress()
const router = useRouter()
const confirmOpen = shallowRef(false)

function confirmReset() {
  reset()
  confirmOpen.value = false
  router.push('/')
}
</script>

<template>
  <v-menu location="bottom end">
    <template #activator="{ props: activatorProps }">
      <v-btn v-bind="activatorProps" :icon="mdiDotsVertical" aria-label="Настройки" title="Настройки" class="mr-1" />
    </template>
    <v-list density="compact" min-width="220">
      <v-list-item :prepend-icon="mdiDeleteOutline" title="Сбросить прогресс" base-color="error" @click="confirmOpen = true" />
    </v-list>
  </v-menu>

  <v-dialog v-model="confirmOpen" max-width="400">
    <v-card title="Сбросить прогресс?">
      <v-card-text>Все отметки о пройденных шагах и ответы на вопросы будут удалены. Отменить это нельзя.</v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn @click="confirmOpen = false">Отмена</v-btn>
        <v-btn color="error" variant="flat" @click="confirmReset">Сбросить</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
