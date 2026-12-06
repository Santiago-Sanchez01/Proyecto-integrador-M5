// @vitest-environment node
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import media from '../../../api/catalog-media/[name]'
import { serveCatalogMedia } from '../../../server/catalog-media'
import { OrderError } from '../../../server/order-errors'
import { PUBLISHED_IMAGE_LIMIT } from '../../utils/catalog-image'

const { readPublished } = vi.hoisted(() => ({
  readPublished: vi.fn<(key: string) => Promise<Uint8Array>>(),
}))
vi.mock('../../../server/r2-catalog', () => ({ r2Catalog: () => ({ readPublished }) }))

const image = await sharp({
  create: { width: 2, height: 2, channels: 3, background: '#d4af37' },
})
  .webp()
  .toBuffer()
const digest = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
const id = '96b4ed19-469b-4cd3-bb91-fe6fe6dcd27d'
const name = id + '-' + digest(image) + '.webp'
const path = '/api/catalog-media/' + name
const request = (target: string, method = 'GET') =>
  new Request('https://example.test' + target, { method })

beforeEach(() => {
  readPublished.mockReset()
  readPublished.mockResolvedValue(image)
})

describe('published catalog media endpoint', () => {
  it.each([path, path + '?name=' + name])('serves the canonical file at %s', async (target) => {
    const result = await media.fetch(request(target))
    expect(readPublished).toHaveBeenCalledExactlyOnceWith('published/' + name)
    expect(result.status).toBe(200)
    expect(Buffer.from(await result.arrayBuffer())).toEqual(image)
    expect(result.headers.get('content-type')).toBe('image/webp')
    expect(result.headers.get('content-length')).toBe(String(image.byteLength))
    expect(result.headers.get('cache-control')).toBe('public, max-age=31536000, immutable')
    expect(result.headers.get('vercel-cdn-cache-control')).toBe('public, s-maxage=86400')
    expect(result.headers.get('x-content-type-options')).toBe('nosniff')
    expect(result.headers.get('content-security-policy')).toBe("default-src 'none'; sandbox")
  })

  it('returns the representation headers on HEAD without returning its bytes', async () => {
    const response = await media.fetch(request(path + '?name=' + name, 'HEAD'))
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('image/webp')
    expect(response.headers.get('content-length')).toBe(String(image.byteLength))
    expect((await response.arrayBuffer()).byteLength).toBe(0)
  })

  it.each([
    path + '?name=' + id + '-' + 'f'.repeat(64) + '.webp',
    path + '?name=' + name + '&name=' + name,
    path + '?name=' + name + '&other=1',
    path + '?other=1',
    path + '?name=',
    path + '?na%6de=' + name,
    path + '?name=' + name.replace('.webp', '%2ewebp'),
    path.replace('.webp', '%2Ewebp'),
    path.replace('.webp', '.png'),
    '/api/catalog-media/%2e%2e%2fstaging%2f' + name,
    '/api/catalog-media/../../staging/' + name,
    '/api/catalog-media/staging/' + name,
  ])(
    'rejects conflicting, malformed or unexpected selectors without reading storage at %s',
    async (target) => {
      const result = await media.fetch(request(target))
      expect(result.status).toBe(404)
      expect(result.headers.get('cache-control')).toBe('no-store')
      expect(result.headers.get('x-content-type-options')).toBe('nosniff')
      expect(readPublished).not.toHaveBeenCalled()
    },
  )

  it('keeps query strings disabled when the Vercel route adapter is not used', async () => {
    const handler = serveCatalogMedia(() => ({ readPublished }))
    expect((await handler(request(path + '?name=' + name))).status).toBe(404)
    expect(readPublished).not.toHaveBeenCalled()
  })

  it('rejects missing published objects with an uncached empty response', async () => {
    readPublished.mockRejectedValueOnce(new OrderError(404, 'upload-not-found'))
    const result = await media.fetch(request(path))
    expect(result.status).toBe(404)
    expect(result.headers.get('cache-control')).toBe('no-store')
    expect(await result.text()).toBe('')
  })

  it('rejects invalid headers, content that conflicts with the hash, and oversized objects', async () => {
    const invalid = Buffer.from('invalid image')
    readPublished
      .mockResolvedValueOnce(invalid)
      .mockResolvedValueOnce(image)
      .mockResolvedValueOnce(Buffer.alloc(PUBLISHED_IMAGE_LIMIT + 1))
    for (const target of [
      '/api/catalog-media/' + id + '-' + digest(invalid) + '.webp',
      '/api/catalog-media/' + id + '-' + '0'.repeat(64) + '.webp',
      path,
    ]) {
      const result = await media.fetch(request(target))
      expect(result.status).toBe(404)
      expect(result.headers.get('cache-control')).toBe('no-store')
    }
  })

  it('rejects other methods with an uncached response', async () => {
    const result = await media.fetch(request(path, 'POST'))
    expect(result.status).toBe(405)
    expect(result.headers.get('allow')).toBe('GET, HEAD')
    expect(result.headers.get('cache-control')).toBe('no-store')
    expect(readPublished).not.toHaveBeenCalled()
  })
})
