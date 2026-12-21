<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { mdiAlertOutline, mdiArrowDown, mdiCertificateOutline, mdiCheckCircle, mdiCloseCircle, mdiLockOutline } from '@mdi/js'
import RichText from '@/components/RichText.vue'
import { addressFor, chainFor, formatDate, scenarios, verdictFor, type CertCard, type Field, type Scenario } from './certs'

const today = new Date()
const scenario = shallowRef<Scenario>('ok')

const chain = computed(() => chainFor(scenario.value, today))
const verdict = computed(() => verdictFor(scenario.value))
const address = computed(() => addressFor(scenario.value))

function isBroken(card: CertCard, field: Field): boolean {
  return card.broken === field
}
</script>

<template>
  <div class="certs">
    <div class="certs__scenarios" role="group" aria-label="Что сломать">
      <v-btn
        v-for="item in scenarios"
        :key="item.id"
        size="small"
        :variant="scenario === item.id ? 'flat' : 'outlined'"
        :color="scenario === item.id ? (item.id === 'ok' ? 'success' : 'error') : undefined"
        :aria-pressed="scenario === item.id"
        @click="scenario = item.id"
      >
        {{ item.label }}
      </v-btn>
    </div>

    <div class="certs__address text-body-medium">
      <v-icon :icon="verdict.ok ? mdiLockOutline : mdiAlertOutline" :color="verdict.ok ? undefined : 'error'" size="16" />
      https://{{ address }}
    </div>

    <ol class="certs__chain" aria-label="Цепочка сертификатов">
      <template v-for="(card, index) in chain" :key="card.subject + card.role">
        <li v-if="index > 0" class="certs__link text-label-medium text-medium-emphasis" aria-hidden="true">
          <v-icon :icon="mdiArrowDown" size="16" />
          подписан этим
        </li>
        <li class="certs__card" :class="{ 'certs__card--broken': card.broken }">
          <div class="certs__card-head">
            <v-icon :icon="mdiCertificateOutline" size="18" />
            <span class="text-label-medium text-medium-emphasis">{{ card.role }}</span>
          </div>
          <div class="certs__subject">{{ card.subject }}</div>
          <dl class="certs__fields text-body-small">
            <template v-if="card.names">
              <dt>Имена</dt>
              <dd :class="{ 'certs__bad': isBroken(card, 'names') }">{{ card.names.join(', ') }}</dd>
            </template>
            <dt>Кем выдан</dt>
            <dd>{{ card.issuer === card.subject ? 'сам собой' : card.issuer }}</dd>
            <dt>Действует до</dt>
            <dd :class="{ 'certs__bad': isBroken(card, 'validTo') }">{{ formatDate(card.validTo) }}</dd>
            <template v-if="card.inStore !== undefined">
              <dt>В хранилище браузера</dt>
              <dd :class="{ 'certs__bad': isBroken(card, 'trust') }">{{ card.inStore ? 'есть' : 'нет' }}</dd>
            </template>
          </dl>
        </li>
      </template>
    </ol>

    <section class="certs__verdict" :class="verdict.ok ? 'certs__verdict--ok' : 'certs__verdict--bad'" aria-live="polite">
      <div class="certs__verdict-head text-title-medium">
        <v-icon :icon="verdict.ok ? mdiCheckCircle : mdiCloseCircle" />
        {{ verdict.ok ? 'Соединение защищено' : 'Подключение не защищено' }}
      </div>
      <code v-if="verdict.code" class="certs__code">{{ verdict.code }}</code>
      <RichText class="text-body-medium" :text="verdict.explain" />
    </section>
  </div>
</template>

<style scoped>
.certs {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.certs__scenarios {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.certs__address {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgb(var(--v-theme-background));
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  overflow-wrap: anywhere;
}

.certs__chain {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.certs__link {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}

.certs__card {
  padding: 10px 14px;
  border-radius: 12px;
  background: rgb(var(--v-theme-surface-light));
  border: 2px solid transparent;
}

.certs__card--broken {
  border-color: rgb(var(--v-theme-error));
}

.certs__card-head {
  display: flex;
  align-items: center;
  gap: 6px;
}

.certs__subject {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-weight: 700;
  margin: 2px 0 6px;
}

.certs__fields {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 2px 12px;
  margin: 0;
}

.certs__fields dt {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.certs__fields dd {
  margin: 0;
  overflow-wrap: anywhere;
}

.certs__bad {
  color: rgb(var(--v-theme-error));
  font-weight: 700;
}

.certs__verdict {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 14px 16px;
  border-radius: 12px;
}

.certs__verdict--ok {
  background: color-mix(in srgb, rgb(var(--v-theme-success)) 14%, transparent);
}

.certs__verdict--bad {
  background: color-mix(in srgb, rgb(var(--v-theme-error)) 14%, transparent);
}

.certs__verdict-head {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
}

.certs__verdict--ok .certs__verdict-head {
  color: rgb(var(--v-theme-success));
}

.certs__verdict--bad .certs__verdict-head {
  color: rgb(var(--v-theme-error));
}

.certs__code {
  align-self: flex-start;
  padding: 2px 8px;
  border-radius: 6px;
  background: rgb(var(--v-theme-background));
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.8125rem;
  overflow-wrap: anywhere;
}
</style>
