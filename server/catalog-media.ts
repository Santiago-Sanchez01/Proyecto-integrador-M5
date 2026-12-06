import { createHash } from 'node:crypto'
import {
  CATALOG_MEDIA_ROUTE,
  PUBLISHED_IMAGE_LIMIT,
  matchesImageHeader,
  publishedImage,
} from '../src/utils/catalog-image.js'
import type { CatalogStorage } from './catalog-uploads.js'
import { OrderError } from './order-errors.js'

export function serveCatalogMedia(
  storage: () => Pick<CatalogStorage, 'readPublished'>,
  routeParameter?: 'name',
) {
  return async (request: Request) => {
    const safeHeaders = {
      'x-content-type-options': 'nosniff',
      'content-security-policy': "default-src 'none'; sandbox",
    }
    const failed = (status: number, headers: Record<string, string> = {}) =>
      new Response(null, {
        status,
        headers: { ...safeHeaders, 'cache-control': 'no-store', ...headers },
      })
    if (request.method !== 'GET' && request.method !== 'HEAD')
      return failed(405, { allow: 'GET, HEAD' })
    const url = new URL(request.url)
    if (!url.pathname.startsWith(CATALOG_MEDIA_ROUTE + '/')) return failed(404)
    const name = url.pathname.slice(CATALOG_MEDIA_ROUTE.length + 1)
    const image = publishedImage(name)
    if (!image) return failed(404)
    // The Vercel rewrite can echo the path segment in the query string.
    if (url.search && (!routeParameter || url.search !== '?' + routeParameter + '=' + name))
      return failed(404)
    try {
      const bytes = await storage().readPublished('published/' + name)
      if (
        bytes.byteLength > PUBLISHED_IMAGE_LIMIT ||
        !matchesImageHeader(bytes, 'image/webp') ||
        createHash('sha256').update(bytes).digest('hex') !== image.digest
      )
        return failed(404)
      return new Response(request.method === 'HEAD' ? null : new Uint8Array(bytes), {
        headers: {
          ...safeHeaders,
          'content-type': 'image/webp',
          'content-length': String(bytes.byteLength),
          'cache-control': 'public, max-age=31536000, immutable',
          'vercel-cdn-cache-control': 'public, s-maxage=86400',
        },
      })
    } catch (error) {
      if (error instanceof OrderError && (error.status === 404 || error.status === 422))
        return failed(404)
      return failed(503)
    }
  }
}
