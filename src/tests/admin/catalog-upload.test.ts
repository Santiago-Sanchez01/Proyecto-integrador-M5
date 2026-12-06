// @vitest-environment node
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import { expect, it, vi } from 'vitest'
import { catalogUploadAccess, digestImage, uploadFields } from '../../../server/catalog-uploads'
import type { UploadFields } from '../../../server/catalog-uploads'
import { demoCatalog, demoMedia, demoPublishedMedia } from '../../../server/demo-catalog'
import {
  CATALOG_MEDIA_ROUTE,
  IMAGE_LIMIT,
  UPLOAD_SECONDS,
  uploadId,
} from '../../utils/catalog-image'
import { s3Catalog } from '../../../server/s3-catalog'
import { optimizeCatalogImage } from '../../../server/image-decoder'
import { r2Catalog } from '../../../server/r2-catalog'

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

it('keeps uploads off by default and makes the smoke operator and SKU override general activation', () => {
  try {
    vi.stubEnv('CATALOG_UPLOAD_SMOKE_TARGET', undefined)
    vi.stubEnv('VITE_CATALOG_UPLOADS_ENABLED', undefined)
    expect(() => catalogUploadAccess('operator')).toThrow('uploads-unavailable')
    vi.stubEnv('CATALOG_UPLOAD_SMOKE_TARGET', 'operator:test-product')
    expect(catalogUploadAccess('operator')).toEqual({ productId: 'test-product' })
    vi.stubEnv('VITE_CATALOG_UPLOADS_ENABLED', 'true')
    expect(() => catalogUploadAccess('another-admin')).toThrow('uploads-unavailable')
    vi.stubEnv('CATALOG_UPLOAD_SMOKE_TARGET', 'operator:../test-product')
    expect(() => catalogUploadAccess('operator')).toThrow('uploads-unavailable')
    vi.stubEnv('CATALOG_UPLOAD_SMOKE_TARGET', undefined)
    expect(catalogUploadAccess('operator')).toEqual({})
  } finally {
    vi.unstubAllEnvs()
  }
})

it('signs a five-minute R2 PUT for the exact staging key, length and content type', async () => {
  vi.stubEnv('VERCEL_ENV', 'production')
  vi.stubEnv('R2_ACCOUNT_ID', 'a'.repeat(32))
  vi.stubEnv('R2_ACCESS_KEY_ID', 'b'.repeat(32))
  vi.stubEnv('R2_SECRET_ACCESS_KEY', 'c'.repeat(64))
  vi.stubEnv('R2_BUCKET_NAME', 'local-catalog-test')
  try {
    const key = 'staging/' + crypto.randomUUID()
    const url = new URL(await r2Catalog().presign(key, intent))
    expect(url.origin).toBe('https://' + 'a'.repeat(32) + '.r2.cloudflarestorage.com')
    expect(url.pathname).toBe('/local-catalog-test/' + key)
    expect(url.searchParams.get('X-Amz-Expires')).toBe('300')
    expect(url.searchParams.get('X-Amz-Credential')).toContain('/auto/s3/aws4_request')
    expect(url.searchParams.get('X-Amz-SignedHeaders')).toBe('content-length;content-type;host')
    vi.stubEnv('R2_SECRET_ACCESS_KEY', undefined)
    expect(() => r2Catalog()).toThrow('uploads-unavailable')
    vi.stubEnv('R2_SECRET_ACCESS_KEY', 'c'.repeat(64))
    vi.stubEnv('R2_ACCOUNT_ID', 'evil.invalid')
    expect(() => r2Catalog()).toThrow('uploads-unavailable')
  } finally {
    vi.unstubAllEnvs()
  }
})

it('signs the regional Ohio upload with the exact size, type, checksum and staging key', async () => {
  vi.stubEnv('VERCEL_ENV', 'production')
  vi.stubEnv('VITE_CATALOG_UPLOADS_ENABLED', 'true')
  vi.stubEnv('AWS_REGION', 'us-east-1')
  vi.stubEnv('AWS_CATALOG_REGION', 'us-east-2')
  vi.stubEnv('AWS_CATALOG_BUCKET', 'comic-vault-local-fixture')
  vi.stubEnv('AWS_CATALOG_ROLE_ARN', 'arn:aws:iam::000000000000:role/local-test')
  vi.stubEnv('AWS_CATALOG_IMAGE_ORIGIN', 'https://demo.cloudfront.net')
  try {
    const key = 'catalog/staging/' + crypto.randomUUID()
    const signed = await s3Catalog().presign(key, intent)
    expect(new URL(signed.url).hostname).toBe(
      'comic-vault-local-fixture.s3.us-east-2.amazonaws.com',
    )
    expect(signed.fields['X-Amz-Credential']).toContain('/us-east-2/s3/aws4_request')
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
it('decodes pixels and rejects a matching signature with truncated pixels, wrong MIME or oversized dimensions', async () => {
  await expect(optimizeCatalogImage(png, 'image/png')).resolves.toBeInstanceOf(Uint8Array)
  await expect(optimizeCatalogImage(png.subarray(0, 40), 'image/png')).rejects.toMatchObject({
    code: 'invalid-image-content',
  })
  await expect(optimizeCatalogImage(png, 'image/webp')).rejects.toMatchObject({
    code: 'invalid-image-content',
  })
  for (const [width, height] of [
    [4097, 1],
    [3000, 3000],
  ]) {
    const oversized = await sharp({ create: { width, height, channels: 3, background: '#ddd' } })
      .png()
      .toBuffer()
    await expect(optimizeCatalogImage(oversized, 'image/png')).rejects.toMatchObject({
      code: 'invalid-image-content',
    })
  }
  for (const [format, mime] of [
    ['jpeg', 'image/jpeg'],
    ['webp', 'image/webp'],
  ] as const) {
    const bytes = await sharp(png).toFormat(format).toBuffer()
    await expect(optimizeCatalogImage(bytes, mime)).resolves.toBeInstanceOf(Uint8Array)
  }
})

it('re-encodes verified images without metadata and rejects APNG data', async () => {
  const source = await sharp(png).jpeg().withMetadata({ orientation: 6 }).toBuffer()
  const encoded = await optimizeCatalogImage(source, 'image/jpeg')
  expect(await sharp(encoded).metadata()).toMatchObject({ format: 'webp', width: 2, height: 2 })
  expect((await sharp(encoded).metadata()).exif).toBeUndefined()
  const chunk = Buffer.alloc(12)
  chunk.write('acTL', 4)
  const animated = Buffer.concat([png.subarray(0, 33), chunk, png.subarray(33)])
  await expect(optimizeCatalogImage(animated, 'image/png')).rejects.toMatchObject({
    code: 'invalid-image-content',
  })
})

it('accepts only the expected PUT bytes and serves only verified published WebP', async () => {
  const id = crypto.randomUUID()
  const staging = 'staging/' + id
  const mockUrl = 'http://localhost' + (await demoCatalog.presign(staging, intent))
  const put = (body: Uint8Array<ArrayBuffer>, mime = intent.mime) =>
    demoMedia(new Request(mockUrl, { method: 'PUT', headers: { 'content-type': mime }, body }))
  expect((await put(new Uint8Array(IMAGE_LIMIT + 1))).status).toBe(422)
  expect((await put(new Uint8Array(png.length))).status).toBe(422)
  expect((await put(png)).status).toBe(204)
  const bytes = await optimizeCatalogImage(
    await demoCatalog.readStaged(staging, intent),
    intent.mime,
  )
  const filename = id + '-' + digestImage(bytes) + '.webp'
  const key = 'published/' + filename
  const publicUrl = 'http://localhost' + CATALOG_MEDIA_ROUTE + '/' + filename
  const fetchMedia = (url: string, method = 'GET') =>
    demoPublishedMedia(new Request(url, { method }))
  expect((await fetchMedia(publicUrl)).status).toBe(404)
  await Promise.all([demoCatalog.publish(key, bytes), demoCatalog.publish(key, bytes)])
  await expect(demoCatalog.publish(key, png)).rejects.toMatchObject({ code: 'upload-conflict' })
  const result = await fetchMedia(publicUrl)
  expect(result.status).toBe(200)
  expect(result.headers.get('content-type')).toBe('image/webp')
  expect(result.headers.get('x-content-type-options')).toBe('nosniff')
  expect(result.headers.get('cache-control')).toContain('immutable')
  expect(new Uint8Array(await result.arrayBuffer())).toEqual(new Uint8Array(bytes))
  expect((await fetchMedia(publicUrl, 'HEAD')).body).toBeNull()
  expect((await fetchMedia(publicUrl, 'PUT')).status).toBe(405)
  expect((await fetchMedia(publicUrl + '?key=staging')).status).toBe(404)
  expect(
    (await fetchMedia('http://localhost' + CATALOG_MEDIA_ROUTE + '/staging%2F' + id)).status,
  ).toBe(404)
  const time = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + UPLOAD_SECONDS * 1000 + 100)
  try {
    expect((await put(png)).status).toBe(403)
  } finally {
    time.mockRestore()
  }
})
