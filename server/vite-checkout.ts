import type { Plugin } from 'vite'

export function demoCheckout(): Plugin {
  return {
    name: 'demo-checkout',
    configureServer(server) {
      if (process.env.VITE_FIREBASE_USE_EMULATORS !== 'true') return
      process.env.FIREBASE_CHECKOUT_USE_EMULATORS = 'true'
      process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099'
      process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080'
      server.middlewares.use(async (incoming, outgoing, next) => {
        if (incoming.url?.split('?')[0] !== '/api/orders') return next()
        try {
          const loaded = await server.ssrLoadModule('/api/orders.ts')
          const entry: unknown = loaded.default
          if (
            !entry ||
            typeof entry !== 'object' ||
            !('fetch' in entry) ||
            typeof entry.fetch !== 'function'
          )
            throw new Error('Missing order handler')
          const headers = new Headers()
          for (const [key, value] of Object.entries(incoming.headers)) {
            if (typeof value === 'string') headers.set(key, value)
          }
          const method = incoming.method ?? 'GET'
          const chunks: Buffer[] = []
          let bytes = 0
          if (method === 'POST')
            for await (const chunk of incoming) {
              const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk))
              bytes += buffer.length
              if (bytes > 16384) {
                outgoing.writeHead(413, {
                  'content-type': 'application/json',
                  'cache-control': 'no-store',
                })
                outgoing.end('{"code":"body-too-large"}')
                return
              }
              chunks.push(buffer)
            }
          const response: unknown = await entry.fetch(
            new Request('http://127.0.0.1/api/orders', {
              method,
              headers,
              ...(method === 'POST' ? { body: Buffer.concat(chunks).toString('utf8') } : {}),
            }),
          )
          if (!(response instanceof Response)) throw new Error('Invalid order response')
          outgoing.writeHead(response.status, Object.fromEntries(response.headers.entries()))
          outgoing.end(await response.text())
        } catch {
          outgoing.writeHead(503, {
            'content-type': 'application/json',
            'cache-control': 'no-store',
          })
          outgoing.end('{"code":"checkout-unavailable"}')
        }
      })
    },
  }
}
