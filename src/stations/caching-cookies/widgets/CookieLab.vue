<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { mdiAlertOutline } from '@mdi/js'
import { evaluateCookie, isRejected, setCookieHeader, type SameSite, type Verdict } from '../cookieModel'

const sameSiteOptions: { value: SameSite; hint: string }[] = [
  { value: 'Strict', hint: 'никогда с чужих сайтов' },
  { value: 'Lax', hint: 'с чужих — только переход по ссылке' },
  { value: 'None', hint: 'с любых сайтов, нужен Secure' },
]

const verdictColor: Record<Verdict, string | undefined> = {
  good: 'success',
  neutral: undefined,
  risk: 'error',
}

const secure = shallowRef(true)
const httpOnly = shallowRef(false)
const sameSite = shallowRef<SameSite>('None')

const attributes = computed(() => ({ secure: secure.value, httpOnly: httpOnly.value, sameSite: sameSite.value }))
const header = computed(() => setCookieHeader(attributes.value))
const rejected = computed(() => isRejected(attributes.value))
const rows = computed(() => evaluateCookie(attributes.value))
const sameSiteHint = computed(() => sameSiteOptions.find((item) => item.value === sameSite.value)?.hint ?? '')
</script>

<template>
  <div class="cookie-lab">
    <code class="cookie-lab__header">{{ header }}</code>

    <div class="cookie-lab__controls">
      <v-switch v-model="secure" color="primary" density="compact" hide-details inset>
        <template #label>
          <span><code>Secure</code> <span class="text-medium-emphasis">— только по HTTPS</span></span>
        </template>
      </v-switch>
      <v-switch v-model="httpOnly" color="primary" density="compact" hide-details inset>
        <template #label>
          <span><code>HttpOnly</code> <span class="text-medium-emphasis">— не видна из JavaScript</span></span>
        </template>
      </v-switch>
      <div>
        <div class="text-body-large"><code>SameSite</code> <span class="text-medium-emphasis">— {{ sameSiteHint }}</span></div>
        <v-chip-group v-model="sameSite" mandatory column color="primary" aria-label="Значение SameSite">
          <v-chip v-for="item in sameSiteOptions" :key="item.value" :value="item.value" filter variant="outlined">
            {{ item.value }}
          </v-chip>
        </v-chip-group>
        <p class="text-body-small text-medium-emphasis">Атрибут не указан — Chrome и Edge считают его <code>Lax</code>.</p>
      </div>
    </div>

    <v-alert v-if="rejected" type="warning" variant="tonal" density="compact" :icon="mdiAlertOutline">
      <code>SameSite=None</code> без <code>Secure</code> Chrome и Edge отклоняют — cookie не сохранится.
    </v-alert>

    <ul class="cookie-lab__rows" aria-live="polite">
      <li v-for="row in rows" :key="row.id" class="cookie-lab__row" :class="`cookie-lab__row--${row.verdict}`">
        <div class="cookie-lab__row-head">
          <span class="text-body-medium font-weight-medium">{{ row.title }}</span>
          <v-chip class="cookie-lab__answer" size="small" :color="verdictColor[row.verdict]" :variant="row.verdict === 'neutral' ? 'outlined' : 'flat'">
            {{ row.answer }}
          </v-chip>
        </div>
        <p class="text-body-small text-medium-emphasis">{{ row.reason }}</p>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.cookie-lab {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.cookie-lab p,
.cookie-lab ul {
  margin: 0;
  padding: 0;
}

.cookie-lab code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.875em;
}

.cookie-lab__header {
  display: block;
  padding: 12px 16px;
  border-radius: 12px;
  background: rgb(var(--v-theme-surface-light));
  overflow-wrap: anywhere;
}

.cookie-lab__controls {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.cookie-lab__rows {
  display: flex;
  flex-direction: column;
  gap: 8px;
  list-style: none;
}

.cookie-lab__row {
  --accent: var(--v-theme-on-surface);
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 14px;
  border-left: 4px solid rgba(var(--accent), 0.3);
  border-radius: 10px;
  background: rgb(var(--v-theme-surface-light));
  transition: border-color 200ms ease;
}

.cookie-lab__row--good {
  --accent: var(--v-theme-success);
  border-left-color: rgb(var(--accent));
}

.cookie-lab__row--risk {
  --accent: var(--v-theme-error);
  border-left-color: rgb(var(--accent));
}

.cookie-lab__row-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.cookie-lab__answer {
  flex-shrink: 0;
}

@media (prefers-reduced-motion: reduce) {
  .cookie-lab__row {
    transition: none;
  }
}
</style>
