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
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            // framework core only: per-component code stays in the chunk of the page that uses it
            {
              name: 'vendor',
              test: /node_modules[\\/](@vue[\\/]|vue[\\/]|vue-router[\\/]|vuetify[\\/]lib[\\/](composables[\\/]|util[\\/]|locale[\\/]|directives[\\/]|iconsets[\\/]|framework\.js))/,
            },
          ],
        },
      },
    },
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
