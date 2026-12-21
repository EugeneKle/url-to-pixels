<script setup lang="ts">
import { mdiArrowRight, mdiCheckBold, mdiCheckCircleOutline, mdiBookOpenPageVariantOutline } from '@mdi/js'
import RichText from '@/components/RichText.vue'
import { useProgress } from '@/composables/useProgress'
import type { Station } from '@/types'

const props = defineProps<{
  station: Station
  score: { firstTry: number; total: number }
  next?: Station
}>()

const { allDone } = useProgress()

const confetti = Array.from({ length: 14 }, (_, index) => ({
  angle: `${(360 / 14) * index}deg`,
  distance: `${70 + (index % 3) * 18}px`,
  color: ['primary', 'secondary', 'tertiary', 'success', 'warning'][index % 5],
}))
</script>

<template>
  <section class="station-finish">
    <div class="station-finish__burst" aria-hidden="true">
      <span
        v-for="(piece, index) in confetti"
        :key="index"
        class="station-finish__piece"
        :style="{ '--angle': piece.angle, '--distance': piece.distance, background: `rgb(var(--v-theme-${piece.color}))` }"
      />
      <span class="station-finish__badge">
        <v-icon :icon="mdiCheckBold" size="44" />
      </span>
    </div>

    <h2 class="text-headline-small font-weight-bold text-center" data-step-title tabindex="-1">
      {{ allDone ? 'Курс пройден!' : 'Урок пройден!' }}
    </h2>
    <p class="text-body-large text-medium-emphasis text-center">«{{ props.station.title }}»</p>

    <v-card v-if="props.station.takeaways.length > 0" class="station-finish__card" flat>
      <v-card-item>
        <v-card-title class="text-title-medium">Главное из урока</v-card-title>
      </v-card-item>
      <v-card-text>
        <ul class="station-finish__takeaways">
          <li v-for="(takeaway, index) in props.station.takeaways" :key="index" :style="{ '--delay': `${index * 120}ms` }">
            <v-icon :icon="mdiCheckCircleOutline" color="success" size="22" />
            <RichText class="text-body-large" :text="takeaway" inline />
          </li>
        </ul>
      </v-card-text>
    </v-card>

    <p v-if="props.score.total > 0" class="text-body-large text-center">
      Вопросы с первой попытки: <strong>{{ props.score.firstTry }} из {{ props.score.total }}</strong>
    </p>

    <div class="station-finish__actions">
      <v-btn
        v-if="props.next"
        color="primary"
        size="x-large"
        variant="flat"
        :to="`/station/${props.next.id}`"
        :append-icon="mdiArrowRight"
        class="station-finish__next"
      >
        <span class="station-finish__next-label">Следующий урок · {{ props.next.title }}</span>
      </v-btn>
      <v-btn
        :color="props.next ? undefined : 'primary'"
        :variant="props.next ? 'tonal' : 'flat'"
        size="large"
        to="/"
        :prepend-icon="mdiBookOpenPageVariantOutline"
      >
        К урокам
      </v-btn>
    </div>
  </section>
</template>

<style scoped>
.station-finish {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 16px;
  padding-top: 8px;
}

.station-finish p,
.station-finish h2 {
  margin: 0;
}

.station-finish__burst {
  position: relative;
  display: grid;
  place-items: center;
  height: 150px;
}

.station-finish__badge {
  display: grid;
  place-items: center;
  width: 88px;
  height: 88px;
  border-radius: 50%;
  background: rgb(var(--v-theme-success));
  color: rgb(var(--v-theme-on-success));
  animation: finish-pop 600ms cubic-bezier(0.34, 1.56, 0.64, 1) both;
}

.station-finish__piece {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 10px;
  height: 10px;
  margin: -5px 0 0 -5px;
  border-radius: 3px;
  opacity: 0;
  animation: finish-burst 900ms ease-out 150ms both;
}

.station-finish__card {
  background: rgb(var(--v-theme-surface));
}

.station-finish__takeaways {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.station-finish__takeaways li {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  animation: finish-rise 400ms ease-out var(--delay) both;
}

.station-finish__actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 8px;
}

.station-finish__next {
  height: auto !important;
  min-height: 56px;
  padding-block: 10px;
}

.station-finish__next :deep(.v-btn__content) {
  white-space: normal;
}

.station-finish__next-label {
  text-align: start;
}

@keyframes finish-pop {
  from {
    transform: scale(0.3);
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
}

@keyframes finish-burst {
  0% {
    opacity: 1;
    transform: rotate(var(--angle)) translateY(0) scale(1);
  }
  100% {
    opacity: 0;
    transform: rotate(var(--angle)) translateY(calc(var(--distance) * -1)) scale(0.6);
  }
}

@keyframes finish-rise {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .station-finish__badge,
  .station-finish__takeaways li {
    animation: none;
  }

  .station-finish__piece {
    display: none;
  }
}
</style>
