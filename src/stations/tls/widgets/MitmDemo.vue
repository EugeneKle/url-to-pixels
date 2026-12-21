<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { mdiAccountTieHat, mdiAlertOctagonOutline, mdiLockOutline, mdiLockOpenVariantOutline, mdiShieldCheckOutline } from '@mdi/js'
import { CLIENT_ADDRESS, SERVER_IP, SITE, fakeRecord, injectedLine, loginRequest, pageLines } from './mitm'

type Protocol = 'http' | 'https'

const protocol = shallowRef<Protocol>('http')
const email = shallowRef('anna@mail.example')
const password = shallowRef('qwerty123')
const sent = shallowRef(false)
const tampered = shallowRef(false)

const secure = computed(() => protocol.value === 'https')
const request = computed(() => loginRequest(email.value, password.value))
const record = computed(() => fakeRecord(request.value.join('\r\n')))
const port = computed(() => (secure.value ? 443 : 80))

watch([protocol, email, password], () => {
  sent.value = false
  tampered.value = false
})
</script>

<template>
  <div class="mitm">
    <div class="mitm__protocols" role="group" aria-label="Протокол">
      <v-btn
        v-for="item in ['http', 'https'] as const"
        :key="item"
        :prepend-icon="item === 'https' ? mdiLockOutline : mdiLockOpenVariantOutline"
        :variant="protocol === item ? 'flat' : 'outlined'"
        :color="protocol === item ? (item === 'https' ? 'success' : 'warning') : undefined"
        :aria-pressed="protocol === item"
        @click="protocol = item"
      >
        {{ item.toUpperCase() }}
      </v-btn>
    </div>

    <section class="mitm__panel">
      <div class="mitm__address text-body-medium">
        <v-icon :icon="secure ? mdiLockOutline : mdiLockOpenVariantOutline" size="16" />
        {{ protocol }}://{{ SITE }}/login
      </div>
      <v-text-field v-model="email" label="E-mail" density="compact" variant="outlined" hide-details />
      <v-text-field
        v-model="password"
        label="Пароль"
        type="password"
        density="compact"
        variant="outlined"
        hide-details
      />
      <v-btn color="primary" :disabled="sent" @click="sent = true">Войти</v-btn>
    </section>

    <section v-if="sent" class="mitm__panel mitm__panel--eve" aria-live="polite">
      <h3 class="mitm__title text-title-small">
        <v-icon :icon="mdiAccountTieHat" size="20" />
        Что видит владелец Wi-Fi
      </h3>
      <p class="mitm__meta">{{ CLIENT_ADDRESS }} → {{ SERVER_IP }}:{{ port }}</p>
      <template v-if="!secure">
        <pre class="mitm__code"><span
          v-for="(line, index) in request"
          :key="index"
          :class="{ 'mitm__leak': index === request.length - 1 }"
        >{{ line }}
</span></pre>
        <p class="mitm__verdict mitm__verdict--bad text-body-medium">Пароль виден целиком. Его можно записать и войти вместо тебя.</p>
      </template>
      <template v-else>
        <p class="mitm__meta">SNI из рукопожатия: {{ SITE }}</p>
        <pre class="mitm__code mitm__code--noise">{{ record.header }}  {{ record.preview }} …</pre>
        <p class="mitm__verdict mitm__verdict--good text-body-medium">
          <span>
            Видно, куда и сколько: {{ record.total }} байт. Что внутри — нет. Первые байты <code>17 03 03</code> — просто метка «зашифрованные данные TLS» и длина.
          </span>
        </p>
      </template>

      <v-btn v-if="!tampered" variant="tonal" color="error" @click="tampered = true">Ева подменяет ответ сервера</v-btn>
      <template v-else>
        <template v-if="!secure">
          <p class="mitm__meta">Страница входа, которую ты получишь в следующий раз:</p>
          <pre class="mitm__code"><span v-for="(line, index) in pageLines" :key="index">{{ line }}
</span><span class="mitm__leak">{{ injectedLine }}
</span></pre>
          <p class="mitm__verdict mitm__verdict--bad text-body-medium">
            <v-icon :icon="mdiAlertOctagonOutline" size="18" />
            <span>Ева дописала в страницу свой скрипт. Браузер не может это заметить и выполнит его как родной — скрипт видит всё, что ты вводишь.</span>
          </p>
        </template>
        <p v-else class="mitm__verdict mitm__verdict--good text-body-medium">
          <v-icon :icon="mdiShieldCheckOutline" size="18" />
          <span>Ева поменяла пару байт шума. Проверка целостности не сошлась — браузер разорвал соединение. Сломать связь она может, подменить незаметно — нет.</span>
        </p>
      </template>
    </section>
  </div>
</template>

<style scoped>
.mitm {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.mitm__protocols {
  display: flex;
  gap: 8px;
}

.mitm__panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px 16px;
  border-radius: 12px;
  background: rgb(var(--v-theme-surface-light));
}

.mitm__panel--eve {
  border-left: 4px solid rgb(var(--v-theme-error));
}

.mitm__address {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgb(var(--v-theme-background));
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  overflow-wrap: anywhere;
}

.mitm__title {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
}

.mitm__meta {
  margin: 0;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.8125rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.mitm__code {
  margin: 0;
  padding: 10px 12px;
  border-radius: 10px;
  background: rgb(var(--v-theme-background));
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.8125rem;
  line-height: 1.5;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.mitm__code--noise {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.mitm__leak {
  color: rgb(var(--v-theme-error));
  font-weight: 700;
}

.mitm__verdict {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: 0;
}

.mitm__verdict--bad {
  color: rgb(var(--v-theme-error));
}

.mitm__verdict--good {
  color: rgb(var(--v-theme-success));
}

.mitm__verdict code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
</style>
