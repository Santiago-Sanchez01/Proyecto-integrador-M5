import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { demoCheckout } from './server/vite-checkout'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    {
      name: 'server-module-boundary',
      transform(_code, id, options) {
        const file = id.split('?')[0]
        const root = import.meta.dirname.replaceAll('\\', '/')
        if (
          !options?.ssr &&
          (file.startsWith(root + '/server/') || file.startsWith(root + '/api/'))
        )
          this.error('Client modules cannot import server or API code.')
      },
    },
    react(),
    demoCheckout(),
  ],
  server: { watch: { ignored: ['**/coverage/**'] } },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/@firebase/')) return 'firebase-sdk'
        },
      },
    },
  },
})
