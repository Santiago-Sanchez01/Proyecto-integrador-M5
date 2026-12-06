import { createHash, randomUUID } from 'node:crypto'
import type { Firestore } from 'firebase-admin/firestore'
import {
  CATALOG_MEDIA_ROUTE,
  IMAGE_LIMIT,
  UPLOAD_SECONDS,
  publishedImage,
  uploadId,
  validMime,
} from '../src/utils/catalog-image.js'
import type { CatalogImageMime } from '../src/utils/catalog-image.js'
import { documentId, record } from '../src/utils/checkout-validation.js'
import { OrderError } from './order-errors.js'
import { optimizeCatalogImage } from './image-decoder.js'

export interface UploadFields {
  mime: CatalogImageMime
  size: number
  checksum: string
}

export interface CatalogStorage {
  presign(key: string, intent: UploadFields): Promise<string>
  readStaged(key: string, intent: UploadFields): Promise<Uint8Array>
  publish(key: string, bytes: Uint8Array): Promise<void>
  readPublished(key: string): Promise<Uint8Array>
}

const UPLOAD_WINDOW = 60 * 60 * 1000
const UPLOADS_PER_WINDOW = 12
const FINALIZE_GRACE = 5 * 60 * 1000

export function catalogUploadAccess(uid: string): { productId?: string } {
  const target = process.env.CATALOG_UPLOAD_SMOKE_TARGET
  if (target !== undefined) {
    const [operator, productId, ...extra] = target.split(':')
    if (operator === uid && documentId(productId) && extra.length === 0) return { productId }
    throw new OrderError(503, 'uploads-unavailable')
  }
  if (process.env.VITE_CATALOG_UPLOADS_ENABLED === 'true') return {}
  throw new OrderError(503, 'uploads-unavailable')
}

export const digestImage = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')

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
  scope: { productId?: string } = {},
) {
  const metadata = uploadFields(body)
  if (!metadata || !record(body) || Object.keys(body).length !== 4 || !documentId(body.productId))
    throw new OrderError(400, 'invalid-image')
  const { productId } = body
  if (scope.productId !== undefined && scope.productId !== productId)
    throw new OrderError(403, 'permission-denied')
  const id = randomUUID()
  const now = Date.now()
  const url = await storage.presign('staging/' + id, metadata)
  const quota = db
    .collection('catalogMediaUploadQuota')
    .doc(createHash('sha256').update(uid).digest('hex'))
  const intent = db.collection('catalogMedia').doc(id)
  await db.runTransaction(async (tx) => {
    const snapshot = await tx.get(quota)
    const start: unknown = snapshot.get('start')
    const count: unknown = snapshot.get('count')
    const current =
      typeof start === 'number' &&
      start > now - UPLOAD_WINDOW &&
      typeof count === 'number' &&
      Number.isInteger(count) &&
      count >= 0
    if (current && count >= UPLOADS_PER_WINDOW) throw new OrderError(429, 'upload-rate-limit')
    tx.set(quota, { start: current ? start : now, count: current ? count + 1 : 1 })
    tx.create(intent, {
      ...metadata,
      productId,
      uid,
      provider: 'r2',
      expiresAt: now + UPLOAD_SECONDS * 1000,
    })
  })
  return { id, url, expiresIn: UPLOAD_SECONDS }
}

function storedPublication(id: string, key: unknown, url: unknown) {
  if (typeof key !== 'string' || !key.startsWith('published/')) return
  const name = key.slice('published/'.length)
  if (publishedImage(name)?.id === id && url === CATALOG_MEDIA_ROUTE + '/' + name)
    return { storageKey: key, url }
}

export async function finishUpload(
  db: Firestore,
  storage: CatalogStorage,
  uid: string,
  body: unknown,
  scope: { productId?: string } = {},
) {
  if (!record(body) || Object.keys(body).length !== 1 || !uploadId(body.id))
    throw new OrderError(400, 'invalid-upload')
  const { id } = body
  const ref = db.collection('catalogMedia').doc(id)
  const snapshot = await ref.get()
  const intent = uploadFields(snapshot.data())
  const productId: unknown = snapshot.get('productId')
  if (
    !intent ||
    snapshot.get('provider') !== 'r2' ||
    snapshot.get('uid') !== uid ||
    !documentId(productId)
  )
    throw new OrderError(404, 'upload-not-found')
  if (scope.productId !== undefined && scope.productId !== productId)
    throw new OrderError(403, 'permission-denied')
  const previous = storedPublication(id, snapshot.get('storageKey'), snapshot.get('url'))
  if (previous) return previous
  if (snapshot.get('storageKey') || snapshot.get('url'))
    throw new OrderError(409, 'upload-conflict')
  const expiresAt: unknown = snapshot.get('expiresAt')
  if (
    typeof expiresAt !== 'number' ||
    !Number.isFinite(expiresAt) ||
    Date.now() > expiresAt + FINALIZE_GRACE
  )
    throw new OrderError(409, 'upload-expired')

  const bytes = await storage.readStaged('staging/' + id, intent)
  if (
    bytes.byteLength !== intent.size ||
    createHash('sha256').update(bytes).digest('base64') !== intent.checksum
  )
    throw new OrderError(422, 'image-metadata-mismatch')
  const verified = await optimizeCatalogImage(bytes, intent.mime)
  const name = id + '-' + digestImage(verified) + '.webp'
  const storageKey = 'published/' + name
  const url = CATALOG_MEDIA_ROUTE + '/' + name
  await storage.publish(storageKey, verified)

  return db.runTransaction(async (tx) => {
    const current = await tx.get(ref)
    if (
      current.get('provider') !== 'r2' ||
      current.get('uid') !== uid ||
      current.get('productId') !== productId ||
      current.get('checksum') !== intent.checksum
    )
      throw new OrderError(409, 'upload-conflict')
    const published = storedPublication(id, current.get('storageKey'), current.get('url'))
    if (published) return published
    if (current.get('storageKey') || current.get('url'))
      throw new OrderError(409, 'upload-conflict')
    tx.update(ref, { storageKey, url, publishedAt: new Date() })
    return { storageKey, url }
  })
}
