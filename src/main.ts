import { createApp } from 'vue'
import App from '@/App.vue'
import { glossaryKey } from '@/glossary'
import { vuetify } from '@/plugins/vuetify'
import { router } from '@/router'
import { termsById } from '@/stations'
import '@/styles/main.css'

createApp(App).use(vuetify).use(router).provide(glossaryKey, termsById).mount('#app')
