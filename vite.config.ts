import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vuetify from 'vite-plugin-vuetify'

export default defineConfig({
  base: './',
  plugins: [vue(), vuetify({ autoImport: true })],
  resolve: {
    // Vite resolves "/src" from the project root
    alias: [{ find: /^@\//, replacement: '/src/' }],
  },
  optimizeDeps: {
    // Vuetify 4: keeps overlay stacking working in dev, see the upgrade guide
    include: [
      'vuetify/components/VOverlay',
      'vuetify/components/VDialog',
      'vuetify/components/VMenu',
      'vuetify/components/VTooltip',
    ],
  },
})
