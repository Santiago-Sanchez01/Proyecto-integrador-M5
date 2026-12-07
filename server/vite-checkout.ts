import type { Plugin } from 'vite'
import { CATALOG_MEDIA_ROUTE, IMAGE_LIMIT } from '../src/utils/catalog-image'
import { CART_BODY_LIMIT } from '../src/utils/cart-write'

const apiModules: Record<string, string> = {
  '/api/orders': '/api/orders.ts',
  '/api/cart': '/api/cart.ts',
  '/api/admin/order-status': '/api/admin/order-status.ts',
  '/api/admin/products': '/api/admin/products.ts',
  '/api/admin/uploads/presign': '/api/admin/uploads/presign.ts',
  '/api/admin/uploads/finalize': '/api/admin/uploads/finalize.ts',
}

export function demoCheckout(): Plugin {
  return {
    name: 'demo-checkout',
    configureServer(server) {
      if (process.env.VITE_FIREBASE_USE_EMULATORS !== 'true') return
      process.env.FIREBASE_CHECKOUT_USE_EMULATORS = 'true'
      process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099'
      process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080'
      server.middlewares.use(async (incoming, outgoing, next) => {
        const path = incoming.url?.split('?')[0] ?? ''
        const isMockMedia = path.startsWith('/api/admin/mock-media/')
        const isPublicMedia = path.startsWith(CATALOG_MEDIA_ROUTE + '/')
        if (!isMockMedia && !isPublicMedia && !Object.hasOwn(apiModules, path)) return next()
        try {
          const loaded = await server.ssrLoadModule(
            isPublicMedia || isMockMedia ? '/server/demo-catalog.ts' : apiModules[path],
          )
          const entry: unknown = loaded.default
          const handler: unknown = isPublicMedia
            ? loaded.demoPublishedMedia
            : isMockMedia
              ? loaded.demoMedia
              : entry && typeof entry === 'object' && 'fetch' in entry && entry.fetch
          if (typeof handler !== 'function') throw new Error('Missing API handler')
          const headers = new Headers()
          for (const [key, value] of Object.entries(incoming.headers)) {
            if (typeof value === 'string') headers.set(key, value)
          }
          const method = incoming.method ?? 'GET'
          const chunks: Buffer[] = []
          let bytes = 0
          const hasBody =
            method === 'POST' || method === 'PATCH' || (isMockMedia && method === 'PUT')
          if (hasBody)
            for await (const chunk of incoming) {
              const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk))
              bytes += buffer.length
              if (
                bytes > (isMockMedia ? IMAGE_LIMIT : path === '/api/cart' ? CART_BODY_LIMIT : 16384)
              ) {
                outgoing.writeHead(413, {
                  'content-type': 'application/json',
                  'cache-control': 'no-store',
                })
                outgoing.end('{"code":"body-too-large"}')
                return
              }
              chunks.push(buffer)
            }
          const response: unknown = await handler(
            new Request('http://127.0.0.1' + (incoming.url ?? path), {
              method,
              headers,
              ...(hasBody ? { body: new Uint8Array(Buffer.concat(chunks)) } : {}),
            }),
          )
          if (!(response instanceof Response)) throw new Error('Invalid order response')
          outgoing.writeHead(response.status, Object.fromEntries(response.headers.entries()))
          outgoing.end(Buffer.from(await response.arrayBuffer()))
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
