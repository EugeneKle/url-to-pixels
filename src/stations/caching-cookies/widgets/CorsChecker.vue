<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { mdiCheckCircleOutline, mdiCloseCircleOutline, mdiMinusCircleOutline } from '@mdi/js'
import {
  API_URL,
  checkCors,
  hasBody,
  PAGE_ORIGIN,
  type AllowOrigin,
  type BodyType,
  type CorsMethod,
  type StageState,
} from '../corsModel'

const methods: CorsMethod[] = ['GET', 'POST', 'PUT', 'DELETE']
const bodies: { value: BodyType; label: string }[] = [
  { value: 'text/plain', label: 'text/plain' },
  { value: 'application/json', label: 'application/json' },
]
const origins: { value: AllowOrigin; label: string }[] = [
  { value: 'none', label: 'нет заголовка' },
  { value: '*', label: '*' },
  { value: PAGE_ORIGIN, label: PAGE_ORIGIN },
  { value: 'https://other.example', label: 'https://other.example' },
]

const stageIcon: Record<StageState, { icon: string; color: string; label: string }> = {
  ok: { icon: mdiCheckCircleOutline, color: 'success', label: 'успех' },
  fail: { icon: mdiCloseCircleOutline, color: 'error', label: 'ошибка' },
  skipped: { icon: mdiMinusCircleOutline, color: 'on-surface', label: 'пропущено' },
}

const method = shallowRef<CorsMethod>('PUT')
const body = shallowRef<BodyType>('application/json')
const authorization = shallowRef(false)
const credentials = shallowRef(false)
const allowOrigin = shallowRef<AllowOrigin>('none')
const allowCredentials = shallowRef(false)
const allowMethods = shallowRef(false)
const allowHeaders = shallowRef(false)

const request = computed(() => ({
  method: method.value,
  body: hasBody(method.value) ? body.value : ('none' as const),
  authorization: authorization.value,
  credentials: credentials.value,
}))

const verdict = computed(() =>
  checkCors(request.value, {
    allowOrigin: allowOrigin.value,
    allowCredentials: allowCredentials.value,
    allowMethods: allowMethods.value,
    allowHeaders: allowHeaders.value,
  }),
)

const summary = computed(() => {
  const states = verdict.value.stages.map((stage) => stage.state)
  if (verdict.value.readable) return states[0] === 'skipped' ? 'простой запрос, сервер разрешил' : 'preflight пройден, сервер разрешил'
  return states[1] === 'skipped' ? 'стоп на preflight: запрос даже не ушёл' : 'запрос выполнен, но ответ заблокирован'
})

const fetchCode = computed(() => {
  const lines = [`fetch('${API_URL}', {`, `  method: '${method.value}',`]
  const headers: string[] = []
  if (request.value.body !== 'none') headers.push(`'Content-Type': '${request.value.body}'`)
  if (authorization.value) headers.push(`Authorization: 'Bearer …'`)
  if (headers.length) lines.push(`  headers: { ${headers.join(', ')} },`)
  if (credentials.value) lines.push(`  credentials: 'include',`)
  lines.push('})')
  return lines.join('\n')
})
</script>

<template>
  <div class="cors-check">
    <div
      class="cors-check__verdict"
      :style="{ '--accent': `var(--v-theme-${verdict.readable ? 'success' : 'error'})` }"
      aria-live="polite"
    >
      <strong class="text-title-medium font-weight-bold">{{ verdict.readable ? 'JS получит ответ' : 'JS ответ не получит' }}</strong>
      <span class="text-body-medium">{{ summary }}</span>
    </div>

    <div class="cors-check__columns">
      <section class="cors-check__panel" aria-label="Запрос со страницы">
        <div class="text-title-small">Запрос с {{ PAGE_ORIGIN }}</div>
        <v-chip-group v-model="method" mandatory column color="primary" aria-label="Метод">
          <v-chip v-for="item in methods" :key="item" :value="item" filter variant="outlined">{{ item }}</v-chip>
        </v-chip-group>
        <div v-if="hasBody(method)">
          <div class="text-label-medium text-medium-emphasis">Тело, Content-Type</div>
          <v-chip-group v-model="body" mandatory column color="primary" aria-label="Content-Type тела">
            <v-chip v-for="item in bodies" :key="item.value" :value="item.value" filter variant="outlined">
              {{ item.label }}
            </v-chip>
          </v-chip-group>
        </div>
        <v-switch v-model="authorization" color="primary" density="compact" hide-details inset>
          <template #label>Заголовок&nbsp;<code>Authorization</code></template>
        </v-switch>
        <v-switch v-model="credentials" color="primary" density="compact" hide-details inset>
          <template #label><code>credentials: 'include'</code></template>
        </v-switch>
        <pre class="cors-check__code">{{ fetchCode }}</pre>
      </section>

      <section class="cors-check__panel" aria-label="Заголовки ответа сервера">
        <div class="text-title-small">Ответ api.example</div>
        <div>
          <div class="text-label-medium text-medium-emphasis">Access-Control-Allow-Origin</div>
          <v-chip-group v-model="allowOrigin" mandatory column color="primary" aria-label="Access-Control-Allow-Origin">
            <v-chip v-for="item in origins" :key="item.value" :value="item.value" filter variant="outlined">
              {{ item.label }}
            </v-chip>
          </v-chip-group>
        </div>
        <v-switch v-model="allowCredentials" color="primary" density="compact" hide-details inset>
          <template #label><code>Allow-Credentials: true</code></template>
        </v-switch>
        <v-switch v-model="allowMethods" color="primary" density="compact" hide-details inset>
          <template #label><code>Allow-Methods: PUT, DELETE</code></template>
        </v-switch>
        <v-switch v-model="allowHeaders" color="primary" density="compact" hide-details inset>
          <template #label><code>Allow-Headers: Content-Type, Authorization</code></template>
        </v-switch>
      </section>
    </div>

    <div class="cors-check__result">
      <ol class="cors-check__stages">
        <li v-for="stage in verdict.stages" :key="stage.title" class="cors-check__stage">
          <v-icon :icon="stageIcon[stage.state].icon" :color="stageIcon[stage.state].color" size="20" />
          <span class="visually-hidden">{{ stageIcon[stage.state].label }}:</span>
          <div>
            <div class="text-label-large">{{ stage.title }}</div>
            <p class="text-body-medium text-medium-emphasis">{{ stage.text }}</p>
          </div>
        </li>
      </ol>
      <div v-if="verdict.consoleError" class="cors-check__console">
        <div class="text-label-medium">Console (примерно так пишет Chrome)</div>
        <code>{{ verdict.consoleError }}</code>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cors-check {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.cors-check p,
.cors-check ol {
  margin: 0;
  padding: 0;
}

.cors-check code,
.cors-check pre {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.8125rem;
}

.cors-check__columns {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 12px;
}

.cors-check__panel {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  padding: 12px 14px;
  border-radius: 12px;
  background: rgb(var(--v-theme-surface-light));
}

.cors-check__code {
  margin: 4px 0 0;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgb(var(--v-theme-surface));
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.cors-check__result {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.cors-check__verdict {
  position: sticky;
  top: var(--v-layout-top, 0px);
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 10px;
  padding: 10px 14px;
  border-left: 4px solid rgb(var(--accent));
  border-radius: 10px;
  background-color: rgb(var(--v-theme-surface));
  background-image: linear-gradient(
    color-mix(in srgb, rgb(var(--accent)) 16%, transparent),
    color-mix(in srgb, rgb(var(--accent)) 16%, transparent)
  );
}

.cors-check__stages {
  display: flex;
  flex-direction: column;
  gap: 8px;
  list-style: none;
}

.cors-check__stage {
  display: grid;
  grid-template-columns: 20px 1fr;
  gap: 10px;
  align-items: start;
}

.cors-check__console {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 14px;
  border-radius: 10px;
  color: rgb(var(--v-theme-error));
  background: color-mix(in srgb, rgb(var(--v-theme-error)) 10%, transparent);
  overflow-wrap: anywhere;
}
</style>
