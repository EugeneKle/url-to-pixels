<script setup lang="ts">
import { mdiFlaskOutline, mdiNoteTextOutline } from '@mdi/js'
import RichText from '@/components/RichText.vue'

const groups = [
  {
    title: 'Привычки',
    items: [
      'Держи вкладку **Network** открытой и включи колонку **Protocol**.',
      'У медленного запроса смотри **Timing**: где именно ушло время.',
      'Раз в спринт гоняй **Lighthouse** и **Performance** на своей странице.',
    ],
  },
  {
    title: 'Инструменты',
    items: [
      '`curl -v https://example.com` — рукопожатие TLS и заголовки руками.',
      '`dig example.com` — DNS-ответ, записи и их [[dns-ttl|TTL]].',
      '**Wireshark** — каждый пакет: SYN, ACK, TLS, QUIC.',
      '**WebPageTest** — [[waterfall|водопад]] с разных точек мира и скоростей сети.',
    ],
  },
  {
    title: 'Темы',
    items: [
      '[[cdn|CDN]] — как контент оказывается рядом с пользователем.',
      '[[http-cache|HTTP-кэш]] вглубь: `stale-while-revalidate`, `immutable`, `Vary`.',
      '**WebSocket** — постоянный двусторонний канал; начинается с HTTP-запроса `Upgrade`.',
      '**Service Workers** — свой прокси между страницей и сетью, офлайн.',
    ],
  },
]
</script>

<template>
  <div class="next-steps">
    <section v-for="group in groups" :key="group.title" class="next-steps__group">
      <h3 class="next-steps__title text-title-small">{{ group.title }}</h3>
      <ul class="next-steps__list text-body-medium">
        <li v-for="item in group.items" :key="item">
          <RichText :text="item" inline />
        </li>
      </ul>
    </section>

    <div class="next-steps__links">
      <v-btn color="phase-finale" variant="flat" :prepend-icon="mdiFlaskOutline" to="/lab">Лаборатория</v-btn>
      <v-btn color="phase-finale" variant="tonal" :prepend-icon="mdiNoteTextOutline" to="/cheatsheet">Шпаргалка</v-btn>
    </div>
  </div>
</template>

<style scoped>
.next-steps {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.next-steps__title {
  margin: 0 0 4px;
  color: rgb(var(--v-theme-phase-finale));
  font-weight: 700;
}

.next-steps__list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  padding-left: 20px;
}

.next-steps__links {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
