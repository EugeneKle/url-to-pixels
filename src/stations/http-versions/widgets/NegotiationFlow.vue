<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { mdiDns, mdiLaptop, mdiServer, mdiServerNetwork } from '@mdi/js'
import NoteBlock from '@/components/NoteBlock.vue'
import PacketFlow from '@/components/PacketFlow.vue'
import RichText from '@/components/RichText.vue'
import type { FlowActor, FlowMessage } from '@/types'

type Network = 'open' | 'blocked'

const actors: FlowActor[] = [
  { id: 'tcp', label: 'Сервер · TCP 443', icon: mdiServer },
  { id: 'browser', label: 'Браузер', icon: mdiLaptop },
  { id: 'udp', label: 'Сервер · UDP 443', icon: mdiServerNetwork },
]

const firstVisit: FlowMessage[] = [
  {
    from: 'browser',
    to: 'tcp',
    label: 'ClientHello',
    note: 'ALPN-список',
    color: 'phase-security',
    detail:
      'Первый визит. Браузер открывает TCP и прямо в приветствии TLS перечисляет версии, которые умеет: `h2`, `http/1.1`. Это [[alpn|ALPN]].',
  },
  {
    from: 'tcp',
    to: 'browser',
    label: 'Выбираю h2',
    note: 'ALPN: h2',
    color: 'phase-security',
    detail:
      'Сервер выбирает версию в ответе на рукопожатие. Отдельного круга на переговоры нет — всё внутри [[tls-handshake|рукопожатия TLS]].',
  },
  {
    from: 'browser',
    to: 'tcp',
    label: 'GET /',
    note: 'h2',
    detail: 'Первый запрос уходит уже бинарными фреймами [[http2]].',
  },
  {
    from: 'tcp',
    to: 'browser',
    label: '200 + Alt-Svc',
    note: 'h3=":443"',
    color: 'success',
    detail:
      'Заголовок [[alt-svc]] `h3=":443"; ma=86400`: «я умею HTTP/3 на UDP-порту 443, помни это сутки». `ma` — max-age в секундах. Браузер запоминает.',
  },
]

const flows: Record<Network, FlowMessage[]> = {
  open: [
    ...firstVisit,
    {
      from: 'browser',
      to: 'udp',
      label: 'QUIC Initial',
      note: 'ALPN: h3',
      color: 'phase-transport',
      detail:
        'Для новых соединений браузер пробует [[quic]] по UDP. Внутри — тот же TLS 1.3 и тот же ALPN, только теперь `h3`.',
    },
    {
      from: 'udp',
      to: 'browser',
      label: 'Handshake',
      note: '1 RTT',
      color: 'phase-transport',
      detail: 'Шифрование и соединение договорились за один [[rtt|RTT]].',
    },
    {
      from: 'browser',
      to: 'udp',
      label: 'GET /app.js',
      note: 'h3',
      color: 'success',
      detail: 'Дальше всё идёт по [[http3]]. В DevTools в колонке Protocol появится `h3`.',
    },
  ],
  blocked: [
    ...firstVisit,
    {
      from: 'browser',
      to: 'udp',
      label: 'QUIC Initial',
      note: 'ALPN: h3',
      color: 'phase-transport',
      lost: true,
      detail: 'Корпоративный файрвол режет UDP — пакет не доходит.',
    },
    {
      from: 'browser',
      to: 'tcp',
      label: 'GET /app.js',
      note: 'fallback h2',
      color: 'success',
      detail:
        'Браузер не ждёт QUIC вечно: TCP-путь у него уже есть (часто он даже гонит оба параллельно). Сайт работает по h2, просто без бонусов HTTP/3.',
    },
  ],
}

const network = shallowRef<Network>('open')
const messages = computed(() => flows[network.value])

const dnsHint =
  'Есть и способ без первого h2-захода: DNS-запись типа `HTTPS` с `alpn="h3"`. Браузер узнаёт про h3 ещё до подключения и может сразу пойти по QUIC.'
</script>

<template>
  <div class="negotiation">
    <v-btn-toggle v-model="network" mandatory color="primary" variant="outlined" divided class="negotiation__toggle">
      <v-btn value="open">UDP открыт</v-btn>
      <v-btn value="blocked">UDP заблокирован</v-btn>
    </v-btn-toggle>
    <PacketFlow :actors="actors" :messages="messages" />
    <NoteBlock label="Ещё быстрее: DNS-запись HTTPS" :icon="mdiDns" color="info">
      <RichText :text="dnsHint" />
    </NoteBlock>
  </div>
</template>

<style scoped>
.negotiation {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.negotiation__toggle {
  align-self: flex-start;
  max-width: 100%;
}
</style>
