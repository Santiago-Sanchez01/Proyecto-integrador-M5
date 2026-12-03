import { createHash, randomUUID } from 'node:crypto'
import type { Firestore } from 'firebase-admin/firestore'
import { IMAGE_LIMIT, UPLOAD_SECONDS, validMime } from '../src/utils/catalog-image.js'
import type { CatalogImageMime } from '../src/utils/catalog-image.js'
import { documentId, record } from '../src/utils/checkout-validation.js'
import { OrderError } from './order-errors.js'
import { validateCatalogPixels } from './image-decoder.js'

export interface UploadFields {
  mime: CatalogImageMime
  size: number
  checksum: string
}
export interface ObjectVersion {
  versionId: string
  etag: string
}
export interface CatalogStorage {
  presign(
    key: string,
    intent: UploadFields,
  ): Promise<{ url: string; fields: Record<string, string> }>
  inspect(key: string): Promise<{
    length?: number
    mime?: string
    checksum?: string
    etag?: string
    versionId?: string
    encoding?: string
  }>
  read(key: string, version: ObjectVersion, size: number): Promise<Uint8Array>
  publish(
    source: string,
    target: string,
    version: ObjectVersion,
    expected: UploadFields,
  ): Promise<void>
  publicUrl(id: string): string
}
export const uploadId = (value: unknown): value is string =>
  typeof value === 'string' &&
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value)
export function uploadFields(value: unknown): UploadFields | null {
  if (
    !record(value) ||
    !validMime(value.mime) ||
    typeof value.size !== 'number' ||
    !Number.isInteger(value.size) ||
    value.size < 1 ||
    value.size > IMAGE_LIMIT ||
    typeof value.checksum !== 'string' ||
    !/^[A-Za-z0-9+/]{43}=$/.test(value.checksum) ||
    Buffer.from(value.checksum, 'base64').toString('base64') !== value.checksum
  )
    return null
  return { mime: value.mime, size: value.size, checksum: value.checksum }
}
export async function beginUpload(
  db: Firestore,
  storage: CatalogStorage,
  uid: string,
  body: unknown,
) {
  const metadata = uploadFields(body)
  if (!metadata || !record(body) || Object.keys(body).length !== 4 || !documentId(body.productId))
    throw new OrderError(400, 'invalid-image')
  const id = randomUUID()
  const signed = await storage.presign('catalog/staging/' + id, metadata)
  await db
    .collection('catalogMedia')
    .doc(id)
    .create({
      ...metadata,
      uid,
      productId: body.productId,
      expiresAt: Date.now() + UPLOAD_SECONDS * 1000,
    })
  return { id, ...signed, expiresIn: UPLOAD_SECONDS }
}
export async function finishUpload(
  db: Firestore,
  storage: CatalogStorage,
  uid: string,
  body: unknown,
) {
  if (!record(body) || Object.keys(body).length !== 1 || !uploadId(body.id))
    throw new OrderError(400, 'invalid-upload')
  const id = body.id
  const ref = db.collection('catalogMedia').doc(id)
  const snapshot = await ref.get()
  const intent = uploadFields(snapshot.data())
  const productId: unknown = snapshot.get('productId')
  if (!intent || snapshot.get('uid') !== uid || !documentId(productId))
    throw new OrderError(404, 'upload-not-found')
  const storageKey = 'catalog/managed/' + id
  const url = storage.publicUrl(id)
  if (snapshot.get('storageKey') === storageKey && snapshot.get('url') === url)
    return { storageKey, url }
  const expiresAt: unknown = snapshot.get('expiresAt')
  if (typeof expiresAt !== 'number' || Date.now() > expiresAt + 300000)
    throw new OrderError(409, 'upload-expired')
  const source = 'catalog/staging/' + id
  await verifyAndPublish(storage, source, storageKey, intent)
  await db.runTransaction(async (tx) => {
    const current = await tx.get(ref)
    if (
      current.get('uid') !== uid ||
      current.get('productId') !== productId ||
      current.get('checksum') !== intent.checksum
    )
      throw new OrderError(409, 'upload-conflict')
    if (current.get('storageKey') === storageKey && current.get('url') === url) return
    if (current.get('storageKey') || current.get('url'))
      throw new OrderError(409, 'upload-conflict')
    tx.update(ref, { storageKey, url, publishedAt: new Date() })
  })
  return { storageKey, url }
}
export async function verifyAndPublish(
  storage: CatalogStorage,
  source: string,
  target: string,
  intent: UploadFields,
) {
  const metadata = await storage.inspect(source)
  if (
    metadata.length !== intent.size ||
    metadata.mime !== intent.mime ||
    metadata.checksum !== intent.checksum ||
    !metadata.etag ||
    !metadata.versionId ||
    metadata.versionId === 'null' ||
    metadata.encoding
  )
    throw new OrderError(422, 'image-metadata-mismatch')
  const version = { versionId: metadata.versionId, etag: metadata.etag }
  const bytes = await storage.read(source, version, intent.size)
  if (
    bytes.byteLength !== intent.size ||
    createHash('sha256').update(bytes).digest('base64') !== intent.checksum
  )
    throw new OrderError(422, 'image-metadata-mismatch')
  await validateCatalogPixels(bytes, intent.mime)
  await storage.publish(source, target, version, intent)
}
