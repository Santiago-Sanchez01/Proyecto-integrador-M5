import {
  CopyObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { createPresignedPost } from '@aws-sdk/s3-presigned-post'
import { awsCredentialsProvider } from '@vercel/oidc-aws-credentials-provider'
import { IMAGE_LIMIT, UPLOAD_SECONDS } from '../src/utils/catalog-image.js'
import type { UploadFields } from './catalog-uploads.js'
import { OrderError } from './order-errors.js'

function http(error: unknown) {
  return error &&
    typeof error === 'object' &&
    '$metadata' in error &&
    error.$metadata &&
    typeof error.$metadata === 'object' &&
    'httpStatusCode' in error.$metadata
    ? error.$metadata.httpStatusCode
    : undefined
}
// Historical AWS adapter. The production API routes use r2Catalog instead.
export function s3Catalog() {
  const {
    AWS_CATALOG_BUCKET: bucket,
    AWS_CATALOG_ROLE_ARN: roleArn,
    AWS_CATALOG_IMAGE_ORIGIN: origin,
  } = process.env
  const region = process.env.AWS_CATALOG_REGION ?? process.env.AWS_REGION
  if (
    process.env.VERCEL_ENV !== 'production' ||
    process.env.VITE_CATALOG_UPLOADS_ENABLED !== 'true' ||
    !region ||
    !/^[a-z]{2}-[a-z]+-\d+$/.test(region) ||
    !bucket ||
    !roleArn ||
    !origin ||
    !/^https:\/\/[a-z0-9-]+\.cloudfront\.net$/.test(origin)
  )
    throw new OrderError(503, 'uploads-unavailable')
  const client = new S3Client({
    region,
    credentials: awsCredentialsProvider({ roleArn, clientConfig: { region } }),
  })
  const head = async (key: string) => {
    try {
      return await client.send(
        new HeadObjectCommand({ Bucket: bucket, Key: key, ChecksumMode: 'ENABLED' }),
      )
    } catch (error) {
      if ([403, 404].includes(Number(http(error)))) throw new OrderError(404, 'upload-not-found')
      throw error
    }
  }
  return {
    presign(key: string, intent: UploadFields) {
      const fields = {
        'Content-Type': intent.mime,
        'x-amz-checksum-algorithm': 'SHA256',
        'x-amz-checksum-sha256': intent.checksum,
      }
      return createPresignedPost(client, {
        Bucket: bucket,
        Key: key,
        Fields: fields,
        Expires: UPLOAD_SECONDS,
        Conditions: [['content-length-range', intent.size, intent.size]],
      })
    },
    async inspect(key: string) {
      const result = await head(key)
      return {
        length: result.ContentLength,
        mime: result.ContentType,
        checksum: result.ChecksumSHA256,
        etag: result.ETag,
        versionId: result.VersionId,
        encoding: result.ContentEncoding,
      }
    },
    async read(key: string, version: { versionId: string; etag: string }, size: number) {
      const result = await client.send(
        new GetObjectCommand({
          Bucket: bucket,
          Key: key,
          VersionId: version.versionId,
          IfMatch: version.etag,
        }),
        { abortSignal: AbortSignal.timeout(10000) },
      )
      const stream = result.Body?.transformToWebStream()
      if (
        !stream ||
        size < 1 ||
        size > IMAGE_LIMIT ||
        result.ContentLength !== size ||
        result.VersionId !== version.versionId ||
        result.ETag !== version.etag ||
        result.ContentEncoding
      ) {
        await stream?.cancel()
        throw new OrderError(422, 'invalid-image-content')
      }
      const reader = stream.getReader()
      const bytes = new Uint8Array(size)
      let offset = 0
      try {
        for (;;) {
          const chunk = await reader.read()
          if (chunk.done) break
          if (offset + chunk.value.byteLength > size) {
            await reader.cancel()
            throw new OrderError(422, 'invalid-image-content')
          }
          bytes.set(chunk.value, offset)
          offset += chunk.value.byteLength
        }
      } finally {
        reader.releaseLock()
      }
      if (offset !== size) throw new OrderError(422, 'invalid-image-content')
      return bytes
    },
    async publish(
      source: string,
      target: string,
      version: { versionId: string; etag: string },
      expected: UploadFields,
    ) {
      try {
        await client.send(
          new CopyObjectCommand({
            Bucket: bucket,
            Key: target,
            CopySource:
              bucket + '/' + source + '?versionId=' + encodeURIComponent(version.versionId),
            CopySourceIfMatch: version.etag,
            IfNoneMatch: '*',
            MetadataDirective: 'REPLACE',
            AnnotationDirective: 'EXCLUDE',
            TaggingDirective: 'REPLACE',
            ContentType: expected.mime,
            ChecksumAlgorithm: 'SHA256',
            CacheControl: 'public,max-age=31536000,immutable',
          }),
        )
      } catch (error) {
        if (http(error) !== 412 && http(error) !== 409) throw error
        const result = await head(target)
        if (
          result.ContentLength !== expected.size ||
          result.ChecksumSHA256 !== expected.checksum ||
          result.ContentType !== expected.mime ||
          result.ContentEncoding
        )
          throw new OrderError(409, 'upload-conflict')
      }
    },
    publicUrl(id: string) {
      return origin + '/catalog/managed/' + id
    },
  }
}
