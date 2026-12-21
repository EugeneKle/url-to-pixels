<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { mdiAccountTieHat, mdiCheck, mdiClose, mdiEqual, mdiLaptop, mdiPlus, mdiServer } from '@mdi/js'
import { basePaint, browserPaints, mix, recipeKey, serverPaints, type Paint } from './colors'

const browserSecret = shallowRef<Paint | null>(null)
const serverSecret = shallowRef<Paint | null>(null)

const ready = computed(() => browserSecret.value !== null && serverSecret.value !== null)

const result = computed(() => {
  const a = browserSecret.value
  const b = serverSecret.value
  if (!a || !b) return undefined
  const browserFinal = [basePaint, b, a]
  const serverFinal = [basePaint, a, b]
  const eve = [basePaint, a, basePaint, b]
  return {
    browserSecret: mix([a]),
    serverSecret: mix([b]),
    browserMix: mix([basePaint, a]),
    serverMix: mix([basePaint, b]),
    browserFinal: mix(browserFinal),
    serverFinal: mix(serverFinal),
    eve: mix(eve),
    same: recipeKey(browserFinal) === recipeKey(serverFinal),
    eveWins: recipeKey(eve) === recipeKey(browserFinal),
  }
})

const pickers = [
  { title: '1. Секрет браузера', hint: 'никому не показывает', paints: browserPaints, model: browserSecret, icon: mdiLaptop },
  { title: '2. Секрет сервера', hint: 'тоже держит при себе', paints: serverPaints, model: serverSecret, icon: mdiServer },
]
</script>

<template>
  <div class="colors">
    <div class="colors__row">
      <span class="v-theme--dark colors__swatch" :style="{ background: mix([basePaint]) }" aria-hidden="true" />
      <span class="text-body-medium">Общая краска — <strong>{{ basePaint.label }}</strong>. Её знают все, и Ева тоже.</span>
    </div>

    <section v-for="picker in pickers" :key="picker.title" class="colors__picker">
      <h3 class="colors__title text-title-small">
        <v-icon :icon="picker.icon" size="18" />
        {{ picker.title }}
        <span class="text-body-small text-medium-emphasis">— {{ picker.hint }}</span>
      </h3>
      <div class="colors__choices" role="group" :aria-label="picker.title">
        <button
          v-for="paint in picker.paints"
          :key="paint.id"
          type="button"
          class="colors__choice"
          :class="{ 'colors__choice--active': picker.model.value?.id === paint.id }"
          :aria-pressed="picker.model.value?.id === paint.id"
          @click="picker.model.value = paint"
        >
          <span class="v-theme--dark colors__swatch colors__swatch--small" :style="{ background: mix([paint]) }" aria-hidden="true" />
          {{ paint.label }}
        </button>
      </div>
    </section>

    <p v-if="!ready" class="colors__hint text-body-medium text-medium-emphasis">Выбери обе секретные краски.</p>

    <template v-if="result">
      <section class="colors__block">
        <h3 class="colors__title text-title-small">3. По сети летят только смеси</h3>
        <div class="colors__row">
          <span class="v-theme--dark colors__swatch" :style="{ background: result.browserMix }" aria-hidden="true" />
          <span class="text-body-medium">браузер → сервер: жёлтая + {{ browserSecret?.label }}</span>
        </div>
        <div class="colors__row">
          <span class="v-theme--dark colors__swatch" :style="{ background: result.serverMix }" aria-hidden="true" />
          <span class="text-body-medium">сервер → браузер: жёлтая + {{ serverSecret?.label }}</span>
        </div>
      </section>

      <section class="colors__block">
        <h3 class="colors__title text-title-small">4. Каждый добавляет свой секрет к чужой смеси</h3>
        <div class="colors__equation">
          <v-icon :icon="mdiLaptop" size="18" />
          <span class="visually-hidden">Браузер: смесь сервера плюс свой секрет равно</span>
          <span class="v-theme--dark colors__swatch colors__swatch--small" :style="{ background: result.serverMix }" aria-hidden="true" />
          <v-icon :icon="mdiPlus" size="16" />
          <span class="v-theme--dark colors__swatch colors__swatch--small" :style="{ background: result.browserSecret }" aria-hidden="true" />
          <v-icon :icon="mdiEqual" size="16" />
          <span class="v-theme--dark colors__swatch" :style="{ background: result.browserFinal }" aria-hidden="true" />
        </div>
        <div class="colors__equation">
          <v-icon :icon="mdiServer" size="18" />
          <span class="visually-hidden">Сервер: смесь браузера плюс свой секрет равно</span>
          <span class="v-theme--dark colors__swatch colors__swatch--small" :style="{ background: result.browserMix }" aria-hidden="true" />
          <v-icon :icon="mdiPlus" size="16" />
          <span class="v-theme--dark colors__swatch colors__swatch--small" :style="{ background: result.serverSecret }" aria-hidden="true" />
          <v-icon :icon="mdiEqual" size="16" />
          <span class="v-theme--dark colors__swatch" :style="{ background: result.serverFinal }" aria-hidden="true" />
        </div>
        <v-chip :color="result.same ? 'success' : 'error'" :prepend-icon="result.same ? mdiCheck : mdiClose" variant="tonal" size="small">
          {{ result.same ? 'Цвета совпали — это общий секрет' : 'Цвета разные' }}
        </v-chip>
      </section>

      <section class="colors__block colors__block--eve">
        <h3 class="colors__title text-title-small">
          <v-icon :icon="mdiAccountTieHat" size="18" />
          5. А Ева?
        </h3>
        <div class="colors__equation">
          <span class="v-theme--dark colors__swatch colors__swatch--small" :style="{ background: result.browserMix }" aria-hidden="true" />
          <v-icon :icon="mdiPlus" size="16" />
          <span class="v-theme--dark colors__swatch colors__swatch--small" :style="{ background: result.serverMix }" aria-hidden="true" />
          <v-icon :icon="mdiEqual" size="16" />
          <span class="v-theme--dark colors__swatch" :style="{ background: result.eve }" aria-hidden="true" />
          <v-icon :icon="mdiClose" color="error" size="18" />
          <span class="v-theme--dark colors__swatch" :style="{ background: result.browserFinal }" aria-hidden="true" />
        </div>
        <p class="text-body-medium">
          Она смешала обе смеси, но жёлтой у неё вдвое больше — цвет не тот. А разделить смесь обратно на краски нельзя.
        </p>
      </section>

      <p class="colors__note text-body-small text-medium-emphasis">
        В TLS вместо красок — математика (ECDHE): «смешать» легко, «разделить» практически невозможно. Сам секрет по сети не летит ни разу.
      </p>
    </template>
  </div>
</template>

<style scoped>
.colors {
  --swatch-border: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 20%, transparent);
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.colors__row,
.colors__equation {
  display: flex;
  align-items: center;
  gap: 10px;
}

.colors__equation {
  gap: 6px;
}

/* swatches carry v-theme--dark so the paint names stay true in the light theme */
.colors__swatch {
  flex: none;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 2px solid var(--swatch-border);
}

.colors__swatch--small {
  width: 28px;
  height: 28px;
}

.colors__picker,
.colors__block {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.colors__block {
  padding: 12px 14px;
  border-radius: 12px;
  background: rgb(var(--v-theme-surface-light));
}

.colors__block--eve {
  border-left: 4px solid rgb(var(--v-theme-error));
}

.colors__block p,
.colors__hint,
.colors__note {
  margin: 0;
}

.colors__title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin: 0;
}

.colors__choices {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.colors__choice {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px 6px 6px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, rgb(var(--v-theme-on-surface)) 25%, transparent);
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.colors__choice--active {
  border-color: rgb(var(--v-theme-primary));
  background: color-mix(in srgb, rgb(var(--v-theme-primary)) 16%, transparent);
  font-weight: 600;
}
</style>
