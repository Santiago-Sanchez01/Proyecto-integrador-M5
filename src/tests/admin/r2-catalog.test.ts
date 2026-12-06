// @vitest-environment node
import { GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { r2Catalog } from '../../../server/r2-catalog'
import { serveCatalogMedia } from '../../../server/catalog-media'
import { IMAGE_LIMIT, PUBLISHED_IMAGE_LIMIT } from '../../utils/catalog-image'

const { send } = vi.hoisted(() => ({ send: vi.fn() }))
vi.mock('@aws-sdk/client-s3', async (original) => ({
  ...(await original<typeof import('@aws-sdk/client-s3')>()),
  S3Client: class {
    send = send
  },
}))
beforeEach(() => {
  vi.stubEnv('VERCEL_ENV', 'production')
  vi.stubEnv('R2_ACCOUNT_ID', 'a'.repeat(32))
  vi.stubEnv('R2_ACCESS_KEY_ID', 'b'.repeat(32))
  vi.stubEnv('R2_SECRET_ACCESS_KEY', 'c'.repeat(64))
  vi.stubEnv('R2_BUCKET_NAME', 'local-catalog-test')
  send.mockReset()
})
afterEach(() => vi.unstubAllEnvs())
const fields = { mime: 'image/png' as const, size: 3, checksum: 'fixture' }
const staged = { ContentType: fields.mime, ContentLength: 3, ETag: '"old"' }
const status = (httpStatusCode: number) => ({ $metadata: { httpStatusCode } })
const response = (bytes: number[], metadata: object) => ({
  ...metadata,
  Body: {
    transformToWebStream: () =>
      new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(Uint8Array.from(bytes))
          controller.close()
        },
      }),
  },
})

it('reads one pinned staging representation and rejects replacement, oversize and short bodies', async () => {
  const storage = r2Catalog()
  send.mockResolvedValueOnce(staged).mockResolvedValueOnce(response([1, 2, 3], staged))
  expect(await storage.readStaged('staging/test', fields)).toEqual(Uint8Array.of(1, 2, 3))
  expect(send.mock.calls[1][0]).toBeInstanceOf(GetObjectCommand)
  expect(send.mock.calls[1][0].input.IfMatch).toBe('"old"')

  send.mockResolvedValueOnce(staged).mockRejectedValueOnce(status(412))
  await expect(storage.readStaged('staging/test', fields)).rejects.toMatchObject({
    code: 'upload-conflict',
  })
  send
    .mockResolvedValueOnce(staged)
    .mockResolvedValueOnce(response([1, 2, 3], { ...staged, ETag: '"new"' }))
  await expect(storage.readStaged('staging/test', fields)).rejects.toMatchObject({
    code: 'image-metadata-mismatch',
  })
  send.mockResolvedValueOnce({ ...staged, ContentLength: IMAGE_LIMIT + 1 })
  await expect(storage.readStaged('staging/test', fields)).rejects.toMatchObject({
    code: 'image-metadata-mismatch',
  })
  for (const bytes of [[1], [1, 2, 3, 4]]) {
    send.mockResolvedValueOnce(staged).mockResolvedValueOnce(response(bytes, staged))
    await expect(storage.readStaged('staging/test', fields)).rejects.toMatchObject({
      code: 'invalid-image-content',
    })
  }
  send.mockRejectedValueOnce(status(404))
  await expect(storage.readStaged('staging/missing', fields)).rejects.toMatchObject({
    code: 'upload-not-found',
  })
})

it('publishes from validated bytes atomically and accepts a conflict only for identical bytes', async () => {
  const storage = r2Catalog()
  const webp = { ContentType: 'image/webp', ContentLength: 3 }
  const bytes = Uint8Array.of(1, 2, 3)
  send
    .mockResolvedValueOnce({})
    .mockRejectedValueOnce(status(412))
    .mockResolvedValueOnce(response([1, 2, 3], webp))
    .mockRejectedValueOnce(status(412))
    .mockResolvedValueOnce(response([4, 5, 6], webp))
  await storage.publish('published/test', bytes)
  expect(send.mock.calls[0][0]).toBeInstanceOf(PutObjectCommand)
  expect(send.mock.calls[0][0].input).toMatchObject({
    IfNoneMatch: '*',
    Body: bytes,
    ContentType: 'image/webp',
  })
  await expect(storage.publish('published/test', bytes)).resolves.toBeUndefined()
  await expect(storage.publish('published/test', bytes)).rejects.toMatchObject({
    code: 'upload-conflict',
  })
})

it('rejects untrusted metadata and answers with uncached controlled errors', async () => {
  const storage = r2Catalog()
  const name = crypto.randomUUID() + '-' + 'a'.repeat(64) + '.webp'
  const request = () => new Request('https://example.test/api/catalog-media/' + name)
  const handler = serveCatalogMedia(() => storage)
  send.mockResolvedValueOnce(response([1], { ContentType: 'text/html', ContentLength: 1 }))
  expect((await handler(request())).status).toBe(404)
  send.mockResolvedValueOnce(
    response([1], { ContentType: 'image/webp', ContentLength: PUBLISHED_IMAGE_LIMIT + 1 }),
  )
  expect((await handler(request())).status).toBe(404)
  send.mockRejectedValueOnce(new Error('private provider details'))
  const unavailable = await handler(request())
  expect(unavailable.status).toBe(503)
  expect(unavailable.headers.get('cache-control')).toBe('no-store')
  expect(await unavailable.text()).toBe('')
})
