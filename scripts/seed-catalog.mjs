import { createServer } from 'vite'
import { initializeApp, deleteApp } from 'firebase/app'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'

const projectId = 'demo-comic-vault'
const health = await fetch('http://127.0.0.1:8080/', { signal: AbortSignal.timeout(3000) })
if (!health.ok || (await health.text()).trim() !== 'Ok') {
  throw new Error('Firestore Emulator is not ready at 127.0.0.1:8080')
}
const app = initializeApp({ projectId }, 'catalog-seed')
let server
try {
  const db = getFirestore(app)
  connectFirestoreEmulator(db, '127.0.0.1', 8080, {
    mockUserToken: { sub: 'catalog-seed', admin: true },
  })
  server = await createServer({
    configFile: false,
    cacheDir: 'node_modules/.vite-seed',
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
  })
  const { seedCatalog } = await server.ssrLoadModule('/src/data/seed.ts')
  console.log(await seedCatalog(db))
} finally {
  await server?.close()
  await deleteApp(app)
}
