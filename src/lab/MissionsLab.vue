<script setup lang="ts">
import { shallowRef } from 'vue'
import { mdiChevronDown, mdiChevronUp, mdiMagnify } from '@mdi/js'
import RichText from '@/components/RichText.vue'
import CopyCommand from '@/lab/CopyCommand.vue'
import StationLink from '@/lab/StationLink.vue'
import { detectOs, missions, type CommandOs } from '@/lab/missions'
import { useMissionChecklist } from '@/lab/useMissionChecklist'

const { done, doneCount, toggle, reset } = useMissionChecklist(missions.map((mission) => mission.id))

const os = shallowRef<CommandOs>(detectOs())
const openId = shallowRef<string | null>(missions.find((mission) => !done.value.has(mission.id))?.id ?? null)

function toggleOpen(id: string) {
  openId.value = openId.value === id ? null : id
}

function confirmReset() {
  if (window.confirm('Снять все галочки?')) reset()
}
</script>

<template>
  <div class="lab-experiment">
    <p class="text-body-medium">
      Маленькие задания в настоящих инструментах. Сделал — поставь галочку, она сохранится в этом браузере.
    </p>

    <div class="missions__progress">
      <span class="text-title-medium font-weight-bold">{{ doneCount }} из {{ missions.length }}</span>
      <v-progress-linear
        :model-value="(doneCount / missions.length) * 100"
        color="success"
        bg-color="surface-light"
        height="8"
        rounded
        :aria-label="`Выполнено ${doneCount} из ${missions.length}`"
      />
    </div>

    <div class="lab-row">
      <span class="text-label-large">Команды для:</span>
      <v-btn-toggle v-model="os" mandatory density="compact" variant="outlined" divided color="primary" aria-label="Операционная система">
        <v-btn value="unix" size="small">Linux / macOS</v-btn>
        <v-btn value="windows" size="small">Windows</v-btn>
      </v-btn-toggle>
    </div>

    <ol class="missions">
      <li
        v-for="(mission, index) in missions"
        :key="mission.id"
        class="missions__item"
        :class="{ 'missions__item--done': done.has(mission.id), 'missions__item--open': openId === mission.id }"
      >
        <div class="missions__head">
          <v-checkbox-btn
            class="missions__check"
            :model-value="done.has(mission.id)"
            color="success"
            density="comfortable"
            :aria-label="`Миссия выполнена: ${mission.title}`"
            @update:model-value="toggle(mission.id)"
          />
          <button
            type="button"
            class="missions__title text-title-small"
            :aria-expanded="openId === mission.id"
            :aria-controls="`mission-${mission.id}`"
            @click="toggleOpen(mission.id)"
          >
            <span class="text-medium-emphasis">{{ index + 1 }}.</span>
            <span class="missions__title-text">{{ mission.title }}</span>
            <v-icon :icon="openId === mission.id ? mdiChevronUp : mdiChevronDown" size="20" />
          </button>
        </div>

        <div v-if="openId === mission.id" :id="`mission-${mission.id}`" class="missions__body">
          <RichText v-if="mission.where" :text="mission.where" class="text-body-medium" />
          <CopyCommand
            v-for="(command, commandIndex) in mission.commands ?? []"
            :key="commandIndex"
            :command="os === 'windows' ? command.windows : command.unix"
          />
          <div class="missions__look">
            <div class="missions__look-label text-label-large">
              <v-icon :icon="mdiMagnify" size="16" />
              Что искать
            </div>
            <RichText :text="mission.look" class="text-body-medium" />
          </div>
          <RichText v-if="mission.note" :text="mission.note" class="text-body-small text-medium-emphasis" />
          <div class="lab-row">
            <StationLink :id="mission.station" />
            <v-btn
              v-if="!done.has(mission.id)"
              size="small"
              variant="tonal"
              color="success"
              @click="toggle(mission.id)"
            >
              Готово
            </v-btn>
          </div>
        </div>
      </li>
    </ol>

    <div v-if="doneCount > 0" class="lab-row">
      <v-btn size="small" variant="text" @click="confirmReset">Сбросить галочки</v-btn>
    </div>
  </div>
</template>

<style scoped>
.missions__progress {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 12px;
}

.missions {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 6px;
}

.missions__item {
  border-radius: 12px;
  background: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 4%, transparent);
}

.missions__item--open {
  background: color-mix(in srgb, rgb(var(--v-theme-primary)) 8%, transparent);
}

.missions__head {
  display: flex;
  align-items: center;
  gap: 2px;
  padding-left: 4px;
}

.missions__check {
  flex: 0 0 auto;
}

.missions__title {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 12px 10px 4px;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}

.missions__title-text {
  flex: 1;
}

.missions__item--done .missions__title-text {
  color: rgb(var(--v-theme-success));
}

.missions__body {
  display: grid;
  gap: 12px;
  padding: 0 16px 16px;
}

.missions__look {
  display: grid;
  gap: 4px;
}

.missions__look-label {
  display: flex;
  align-items: center;
  gap: 4px;
  font-weight: 600;
  color: rgb(var(--v-theme-secondary));
}
</style>
