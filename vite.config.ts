import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { demoCheckout } from './server/vite-checkout'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), demoCheckout()],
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
