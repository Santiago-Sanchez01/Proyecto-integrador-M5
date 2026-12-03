// @vitest-environment node
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import { expect, it, vi } from 'vitest'
import { uploadFields, uploadId, verifyAndPublish } from '../../../server/catalog-uploads'
import type { CatalogStorage, UploadFields } from '../../../server/catalog-uploads'
import { demoCatalog, demoMedia } from '../../../server/demo-catalog'
import { IMAGE_LIMIT, UPLOAD_SECONDS } from '../../utils/catalog-image'
import { s3Catalog } from '../../../server/s3-catalog'
import { validateCatalogPixels } from '../../../server/image-decoder'

vi.mock('@vercel/oidc-aws-credentials-provider', () => ({
  awsCredentialsProvider: () => async () => ({
    accessKeyId: 'LOCAL_FIXTURE_ACCESS_KEY',
    secretAccessKey: 'local-fixture-key-without-real-permissions',
  }),
}))
const png = Uint8Array.from(
  await sharp({ create: { width: 2, height: 2, channels: 3, background: '#d4af37' } })
    .png()
    .toBuffer(),
)
const checksum = createHash('sha256').update(png).digest('base64')
const intent: UploadFields = { mime: 'image/png', size: png.length, checksum }

it('signs an exact size, type, checksum and staging key using the SDK without AWS calls', async () => {
  vi.stubEnv('VERCEL_ENV', 'production')
  vi.stubEnv('VITE_CATALOG_UPLOADS_ENABLED', 'true')
  vi.stubEnv('AWS_REGION', 'us-east-1')
  vi.stubEnv('AWS_CATALOG_BUCKET', 'comic-vault-local-fixture')
  vi.stubEnv('AWS_CATALOG_ROLE_ARN', 'arn:aws:iam::000000000000:role/local-test')
  vi.stubEnv('AWS_CATALOG_IMAGE_ORIGIN', 'https://demo.cloudfront.net')
  try {
    const key = 'catalog/staging/' + crypto.randomUUID()
    const signed = await s3Catalog().presign(key, intent)
    const policy = JSON.parse(Buffer.from(signed.fields.Policy, 'base64').toString())
    expect(policy.conditions).toEqual(
      expect.arrayContaining([
        ['content-length-range', intent.size, intent.size],
        { key },
        { 'Content-Type': intent.mime },
        { 'x-amz-checksum-sha256': checksum },
      ]),
    )
    expect(Date.parse(policy.expiration) - Date.now()).toBeGreaterThan(295000)
    expect(Date.parse(policy.expiration) - Date.now()).toBeLessThanOrEqual(300000)
  } finally {
    vi.unstubAllEnvs()
  }
})
it('enforces allowed MIME, checksum and length at presign', () => {
  expect(uploadFields(intent)).toEqual(intent)
  for (const input of [
    { ...intent, mime: 'image/svg+xml' },
    { ...intent, size: 0 },
    { ...intent, size: IMAGE_LIMIT + 1 },
    { ...intent, checksum: 'abc' },
  ])
    expect(uploadFields(input)).toBeNull()
  expect(uploadId('../x')).toBe(false)
})
it('rejects a missing object, tampered metadata, and fake image bytes', async () => {
  const publish = vi.fn()
  const read = vi.fn(async () => png)
  const inspect = vi
    .fn()
    .mockRejectedValueOnce(new Error('missing'))
    .mockResolvedValueOnce({
      mime: intent.mime,
      length: png.length + 1,
      etag: 'original',
      checksum,
    })
    .mockResolvedValue({
      mime: intent.mime,
      length: png.length,
      etag: 'original',
      versionId: 'v1',
      checksum,
    })
  const storage: CatalogStorage = { ...demoCatalog, publish, read, inspect }
  await expect(verifyAndPublish(storage, 'staging', 'public', intent)).rejects.toThrow('missing')
  await expect(verifyAndPublish(storage, 'staging', 'public', intent)).rejects.toMatchObject({
    code: 'image-metadata-mismatch',
  })
  read.mockResolvedValueOnce(new Uint8Array(png.length))
  await expect(verifyAndPublish(storage, 'staging', 'public', intent)).rejects.toMatchObject({
    code: 'image-metadata-mismatch',
  })
  expect(publish).not.toHaveBeenCalled()
  await verifyAndPublish(storage, 'staging', 'public', intent)
  expect(read).toHaveBeenLastCalledWith(
    'staging',
    { etag: 'original', versionId: 'v1' },
    intent.size,
  )
  expect(publish).toHaveBeenCalledWith(
    'staging',
    'public',
    { etag: 'original', versionId: 'v1' },
    intent,
  )
})
it('decodes pixels and rejects a matching signature with truncated pixels, wrong MIME or oversized dimensions', async () => {
  await expect(validateCatalogPixels(png, 'image/png')).resolves.toBeUndefined()
  await expect(validateCatalogPixels(png.subarray(0, 40), 'image/png')).rejects.toMatchObject({
    code: 'invalid-image-content',
  })
  await expect(validateCatalogPixels(png, 'image/webp')).rejects.toMatchObject({
    code: 'invalid-image-content',
  })
  for (const [width, height] of [
    [4097, 1],
    [3000, 3000],
  ]) {
    const oversized = await sharp({ create: { width, height, channels: 3, background: '#ddd' } })
      .png()
      .toBuffer()
    await expect(validateCatalogPixels(oversized, 'image/png')).rejects.toMatchObject({
      code: 'invalid-image-content',
    })
  }
  for (const [format, mime] of [
    ['jpeg', 'image/jpeg'],
    ['webp', 'image/webp'],
  ] as const) {
    const bytes = await sharp(png).toFormat(format).toBuffer()
    await expect(validateCatalogPixels(bytes, mime)).resolves.toBeUndefined()
  }
})
it('simulates a direct signed upload, prevents invalid replays and serves only finalized media', async () => {
  const id = crypto.randomUUID()
  const staging = 'catalog/staging/' + id
  const published = 'catalog/managed/' + id
  const signed = await demoCatalog.presign(staging, intent)
  const body = new FormData()
  body.set('file', new Blob([png], { type: 'image/png' }), 'fixture.png')
  const url = 'http://localhost' + signed.url
  expect((await demoMedia(new Request(url, { method: 'POST', body }))).status).toBe(204)
  const publicUrl = 'http://localhost' + demoCatalog.publicUrl(id)
  expect((await demoMedia(new Request(publicUrl))).status).toBe(404)
  await verifyAndPublish(demoCatalog, staging, published, intent)
  expect(await (await demoMedia(new Request(publicUrl))).arrayBuffer()).toEqual(png.buffer)
  const invalid = new FormData()
  invalid.set('file', new Blob([new Uint8Array(png.length)], { type: 'image/png' }), 'fake.png')
  expect((await demoMedia(new Request(url, { method: 'POST', body: invalid }))).status).toBe(422)
  const time = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + UPLOAD_SECONDS * 1000 + 100)
  try {
    expect((await demoMedia(new Request(url, { method: 'POST', body }))).status).toBe(403)
  } finally {
    time.mockRestore()
  }
})
