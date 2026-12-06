import { GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { IMAGE_LIMIT, PUBLISHED_IMAGE_LIMIT, UPLOAD_SECONDS } from '../src/utils/catalog-image.js'
import type { CatalogStorage } from './catalog-uploads.js'
import { readImageBytes } from './catalog-stream.js'
import { OrderError } from './order-errors.js'

function httpStatus(error: unknown) {
  if (error && typeof error === 'object' && '$metadata' in error) {
    const metadata = error.$metadata
    if (metadata && typeof metadata === 'object' && 'httpStatusCode' in metadata)
      return metadata.httpStatusCode
  }
}

const credential = (value: string | undefined): value is string =>
  typeof value === 'string' && /^[!-~]{32,128}$/.test(value)
const requestOptions = () => ({ abortSignal: AbortSignal.timeout(8000) })

export function r2Catalog(): CatalogStorage {
  const { R2_ACCOUNT_ID, R2_BUCKET_NAME, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY } = process.env
  if (
    process.env.VERCEL_ENV !== 'production' ||
    !R2_ACCOUNT_ID ||
    !/^[a-f0-9]{32}$/.test(R2_ACCOUNT_ID) ||
    !R2_BUCKET_NAME ||
    !/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(R2_BUCKET_NAME) ||
    !credential(R2_ACCESS_KEY_ID) ||
    !credential(R2_SECRET_ACCESS_KEY)
  )
    throw new OrderError(503, 'uploads-unavailable')

  const Bucket = R2_BUCKET_NAME
  const client = new S3Client({
    endpoint: 'https://' + R2_ACCOUNT_ID + '.r2.cloudflarestorage.com',
    region: 'auto',
    forcePathStyle: true,
    credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  })

  async function forObject<T>(read: () => Promise<T>) {
    try {
      return await read()
    } catch (error) {
      if (httpStatus(error) === 404) throw new OrderError(404, 'upload-not-found')
      if (httpStatus(error) === 412) throw new OrderError(409, 'upload-conflict')
      throw error
    }
  }
  async function readPublished(Key: string) {
    const result = await forObject(() =>
      client.send(new GetObjectCommand({ Bucket, Key }), requestOptions()),
    )
    const stream = result.Body?.transformToWebStream()
    if (result.ContentType !== 'image/webp' || result.ContentEncoding) {
      await stream?.cancel()
      throw new OrderError(422, 'invalid-image-content')
    }
    return readImageBytes(stream, result.ContentLength ?? 0, PUBLISHED_IMAGE_LIMIT)
  }

  return {
    async presign(Key, intent) {
      const url = await getSignedUrl(
        client,
        new PutObjectCommand({
          Bucket,
          Key,
          ContentType: intent.mime,
          ContentLength: intent.size,
        }),
        {
          expiresIn: UPLOAD_SECONDS,
          signableHeaders: new Set(['content-length', 'content-type']),
        },
      )
      const signedHeaders = new URL(url).searchParams.get('X-Amz-SignedHeaders')?.split(';')
      if (!signedHeaders?.includes('content-length') || !signedHeaders.includes('content-type'))
        throw new OrderError(503, 'uploads-unavailable')
      return url
    },
    async readStaged(Key, intent) {
      const head = await forObject(() =>
        client.send(new HeadObjectCommand({ Bucket, Key }), requestOptions()),
      )
      if (
        head.ContentLength !== intent.size ||
        head.ContentType !== intent.mime ||
        head.ContentEncoding ||
        !head.ETag
      )
        throw new OrderError(422, 'image-metadata-mismatch')
      const result = await forObject(() =>
        client.send(new GetObjectCommand({ Bucket, Key, IfMatch: head.ETag }), requestOptions()),
      )
      const stream = result.Body?.transformToWebStream()
      if (
        result.ContentLength !== intent.size ||
        result.ContentType !== intent.mime ||
        result.ContentEncoding ||
        result.ETag !== head.ETag
      ) {
        await stream?.cancel()
        throw new OrderError(422, 'image-metadata-mismatch')
      }
      return readImageBytes(stream, intent.size, IMAGE_LIMIT)
    },
    async publish(Key, bytes) {
      try {
        await client.send(
          new PutObjectCommand({
            Bucket,
            Key,
            Body: bytes,
            IfNoneMatch: '*',
            ContentType: 'image/webp',
            ContentLength: bytes.byteLength,
          }),
          requestOptions(),
        )
      } catch (error) {
        if (httpStatus(error) !== 412) throw error
        const existing = await readPublished(Key)
        if (!Buffer.from(existing).equals(bytes)) throw new OrderError(409, 'upload-conflict')
      }
    },
    readPublished,
  }
}
