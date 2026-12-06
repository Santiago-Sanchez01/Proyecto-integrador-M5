// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CopyObjectCommand, GetObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3'
import type { UploadFields } from '../../../server/catalog-uploads'
import { s3Catalog } from '../../../server/s3-catalog'
const { send, createClient, credentialsProvider } = vi.hoisted(() => ({
  send: vi.fn(),
  createClient: vi.fn(),
  credentialsProvider: vi.fn(() => vi.fn()),
}))
vi.mock('@aws-sdk/client-s3', async (original) => ({
  ...(await original<typeof import('@aws-sdk/client-s3')>()),
  S3Client: class {
    send = send

    constructor(config: unknown) {
      createClient(config)
    }
  },
}))
vi.mock('@vercel/oidc-aws-credentials-provider', () => ({
  awsCredentialsProvider: credentialsProvider,
}))
const source = 'catalog/staging/a'
const target = 'catalog/managed/a'
const version = { etag: '"source"', versionId: 'source+1' }
const intent: UploadFields = { mime: 'image/png', size: 3, checksum: 'fixture-checksum' }
const status = (httpStatusCode: number) => ({ $metadata: { httpStatusCode } })
const metadata = {
  ContentType: intent.mime,
  ContentLength: intent.size,
  VersionId: version.versionId,
  ETag: version.etag,
  ChecksumSHA256: intent.checksum,
}
function data(parts: number[][]) {
  return {
    ...metadata,
    Body: {
      transformToWebStream: () =>
        new ReadableStream<Uint8Array>({
          start(controller) {
            parts.forEach((part) => controller.enqueue(Uint8Array.from(part)))
            controller.close()
          },
        }),
    },
  }
}
beforeEach(() => {
  send.mockReset()
  createClient.mockClear()
  credentialsProvider.mockClear()
  vi.stubEnv('VERCEL_ENV', 'production')
  vi.stubEnv('VITE_CATALOG_UPLOADS_ENABLED', 'true')
  vi.stubEnv('AWS_CATALOG_REGION', undefined)
  vi.stubEnv('AWS_REGION', 'us-east-1')
  vi.stubEnv('AWS_CATALOG_BUCKET', 'catalog-test-fixture')
  vi.stubEnv('AWS_CATALOG_ROLE_ARN', 'arn:aws:iam::000000000000:role/catalog-fixture')
  vi.stubEnv('AWS_CATALOG_IMAGE_ORIGIN', 'https://catalog-test.cloudfront.net')
})
afterEach(() => vi.unstubAllEnvs())
describe('versioned S3 catalog adapter', () => {
  it('requires approved deployment configuration and builds a stable CloudFront URL', () => {
    expect(s3Catalog().publicUrl('a')).toBe('https://catalog-test.cloudfront.net/catalog/managed/a')
    vi.stubEnv('VITE_CATALOG_UPLOADS_ENABLED', undefined)
    expect(() => s3Catalog()).toThrow('uploads-unavailable')
    vi.stubEnv('VITE_CATALOG_UPLOADS_ENABLED', 'true')
    vi.stubEnv('VERCEL_ENV', 'preview')
    expect(() => s3Catalog()).toThrow('uploads-unavailable')
    expect(send).not.toHaveBeenCalled()
  })
  it('uses the configured catalog region for S3 and STS, with the legacy region as a fallback', () => {
    s3Catalog()
    expect(createClient).toHaveBeenLastCalledWith(expect.objectContaining({ region: 'us-east-1' }))
    vi.stubEnv('AWS_CATALOG_REGION', 'us-east-2')
    s3Catalog()
    expect(createClient).toHaveBeenLastCalledWith(expect.objectContaining({ region: 'us-east-2' }))
    expect(credentialsProvider).toHaveBeenLastCalledWith({
      roleArn: 'arn:aws:iam::000000000000:role/catalog-fixture',
      clientConfig: { region: 'us-east-2' },
    })
  })
  it('rejects missing or malformed regions before constructing AWS clients', () => {
    for (const region of ['', ' us-east-2', 'https://example.test', 'us-east']) {
      vi.stubEnv('AWS_CATALOG_REGION', region)
      expect(() => s3Catalog()).toThrow('uploads-unavailable')
    }
    vi.stubEnv('AWS_CATALOG_REGION', undefined)
    vi.stubEnv('AWS_REGION', undefined)
    expect(() => s3Catalog()).toThrow('uploads-unavailable')
    expect(createClient).not.toHaveBeenCalled()
    expect(credentialsProvider).not.toHaveBeenCalled()
  })
  it('reads checksum and source version, maps missing objects and propagates unexpected AWS errors', async () => {
    const storage = s3Catalog()
    send
      .mockResolvedValueOnce(metadata)
      .mockRejectedValueOnce(status(404))
      .mockRejectedValueOnce(status(403))
      .mockRejectedValueOnce(status(503))
    expect(await storage.inspect(source)).toEqual({
      ...version,
      length: 3,
      mime: intent.mime,
      checksum: intent.checksum,
      encoding: undefined,
    })
    expect(send.mock.calls[0][0]).toBeInstanceOf(HeadObjectCommand)
    expect(send.mock.calls[0][0].input).toMatchObject({ Key: source, ChecksumMode: 'ENABLED' })
    await expect(storage.inspect(source)).rejects.toMatchObject({ code: 'upload-not-found' })
    await expect(storage.inspect(source)).rejects.toMatchObject({ code: 'upload-not-found' })
    await expect(storage.inspect(source)).rejects.toEqual(status(503))
  })
  it('reads exactly the inspected version and cancels an oversized response', async () => {
    const storage = s3Catalog()
    send
      .mockResolvedValueOnce(data([[1], [2, 3]]))
      .mockResolvedValueOnce(data([[1, 2, 3, 4]]))
      .mockResolvedValueOnce(data([[1]]))
      .mockResolvedValueOnce({ ...data([[1, 2, 3]]), VersionId: 'replaced' })
    await expect(storage.read(source, version, 3)).resolves.toEqual(Uint8Array.of(1, 2, 3))
    expect(send.mock.calls[0][0]).toBeInstanceOf(GetObjectCommand)
    expect(send.mock.calls[0][0].input).toMatchObject({
      Key: source,
      VersionId: version.versionId,
      IfMatch: version.etag,
    })
    for (let index = 0; index < 3; index++)
      await expect(storage.read(source, version, 3)).rejects.toMatchObject({
        code: 'invalid-image-content',
      })
  })
  it('copies the pinned version once and accepts a retry only for an identical published object', async () => {
    const storage = s3Catalog()
    send
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(status(412))
      .mockResolvedValueOnce(metadata)
      .mockRejectedValueOnce(status(409))
      .mockResolvedValueOnce({ ...metadata, ChecksumSHA256: 'different' })
      .mockRejectedValueOnce(status(500))
    await storage.publish(source, target, version, intent)
    const command = send.mock.calls[0][0]
    expect(command).toBeInstanceOf(CopyObjectCommand)
    expect(command.input).toMatchObject({
      Key: target,
      CopySource: 'catalog-test-fixture/' + source + '?versionId=source%2B1',
      CopySourceIfMatch: version.etag,
      IfNoneMatch: '*',
      ContentType: intent.mime,
      ChecksumAlgorithm: 'SHA256',
    })
    await expect(storage.publish(source, target, version, intent)).resolves.toBeUndefined()
    await expect(storage.publish(source, target, version, intent)).rejects.toMatchObject({
      code: 'upload-conflict',
    })
    await expect(storage.publish(source, target, version, intent)).rejects.toEqual(status(500))
  })
})
