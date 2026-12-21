<script setup lang="ts">
import { shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import { mdiCheck, mdiDeleteOutline, mdiTuneVariant } from '@mdi/js'
import { useProgress } from '@/composables/useProgress'
import { accents, useThemePreference } from '@/composables/useThemePreference'

const { isDark, primary, setAccent } = useThemePreference()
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
      <v-btn v-bind="activatorProps" :icon="mdiTuneVariant" aria-label="Настройки" title="Настройки" class="mr-1" />
    </template>
    <v-list min-width="244" rounded="xl" class="pa-2">
      <v-list-subheader>Цвет интерфейса</v-list-subheader>
      <v-list-item
        v-for="accent in accents"
        :key="accent.light"
        :title="accent.label"
        :active="primary === (isDark ? accent.dark : accent.light)"
        :append-icon="primary === (isDark ? accent.dark : accent.light) ? mdiCheck : undefined"
        rounded="pill"
        @click="setAccent(accent)"
      >
        <template #prepend>
          <v-avatar :color="isDark ? accent.dark : accent.light" size="24" />
        </template>
      </v-list-item>
      <v-divider class="my-2" />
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
