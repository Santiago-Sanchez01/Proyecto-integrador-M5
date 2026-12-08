import { readdirSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { demoCheckout } from './server/vite-checkout'
import { homeMediaFiles, homeMediaRelease } from './src/constants/home-media'

function verifyPublicHomeMedia() {
  const root = resolve(import.meta.dirname, 'public/images/home')
  const expected = new Set(
    homeMediaRelease.assets.flatMap((name) => Object.values(homeMediaFiles(name))),
  )
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (entry.isDirectory()) continue
    if (entry.name === '.gitkeep' && entry.isFile()) continue
    const file = relative(root, resolve(entry.parentPath, entry.name)).replaceAll('\\', '/')
    if (!entry.isFile() || !expected.delete(file)) {
      throw new Error(`Unregistered public homepage media: ${file}`)
    }
  }
  if (expected.size)
    throw new Error(`Missing registered homepage media: ${[...expected].join(', ')}`)
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    {
      name: 'public-home-media',
      apply: 'build',
      buildStart: verifyPublicHomeMedia,
    },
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
