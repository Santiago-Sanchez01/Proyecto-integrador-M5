import { createHash, randomUUID } from 'node:crypto'
import { IMAGE_LIMIT, UPLOAD_SECONDS } from '../src/utils/catalog-image.js'
import type { CatalogStorage, UploadFields } from './catalog-uploads.js'
import { OrderError } from './order-errors.js'

const slots = new Map<string, { key: string; expected: UploadFields; expiresAt: number }>()
const files = new Map<string, { file: Blob; checksum: string }>()
const root = '/api/admin/mock-media'
export const demoCatalog: CatalogStorage = {
  async presign(key, expected) {
    for (const [id, slot] of slots)
      if (Date.now() > slot.expiresAt + 300000) {
        slots.delete(id)
        files.delete(slot.key)
      }
    const id = randomUUID()
    slots.set(id, { key, expected, expiresAt: Date.now() + UPLOAD_SECONDS * 1000 })
    return { url: root + '/' + id, fields: {} }
  },
  async inspect(key) {
    const blob = files.get(key)
    if (!blob) throw new OrderError(404, 'upload-not-found')
    return {
      length: blob.file.size,
      mime: blob.file.type,
      checksum: blob.checksum,
      etag: blob.checksum,
      versionId: blob.checksum,
    }
  },
  async read(key, version, size) {
    const blob = files.get(key)
    if (
      !blob ||
      blob.checksum !== version.etag ||
      blob.checksum !== version.versionId ||
      blob.file.size !== size
    )
      throw new OrderError(409, 'upload-conflict')
    return new Uint8Array(await blob.file.arrayBuffer())
  },
  async publish(source, target, version) {
    const blob = files.get(source)
    const existing = files.get(target)
    if (
      !blob ||
      blob.checksum !== version.etag ||
      blob.checksum !== version.versionId ||
      (existing && existing.checksum !== version.etag)
    )
      throw new OrderError(409, 'upload-conflict')
    if (!existing) files.set(target, blob)
  },
  publicUrl(id) {
    return root + '/' + id
  },
}
export async function demoMedia(request: Request) {
  const id = new URL(request.url).pathname.slice(root.length + 1)
  const response = (status: number) => new Response(null, { status })
  if (request.method === 'GET') {
    const item = files.get('catalog/managed/' + id)
    return item
      ? new Response(item.file, {
          headers: { 'content-type': item.file.type, 'x-content-type-options': 'nosniff' },
        })
      : response(404)
  }
  if (request.method !== 'POST') return response(405)
  const slot = slots.get(id)
  if (!slot || Date.now() > slot.expiresAt) return response(403)
  const body = await request.formData()
  const file = body.get('file')
  if (
    !(file instanceof Blob) ||
    file.size > IMAGE_LIMIT ||
    file.size !== slot.expected.size ||
    file.type !== slot.expected.mime
  )
    return response(422)
  const checksum = createHash('sha256')
    .update(Buffer.from(await file.arrayBuffer()))
    .digest('base64')
  if (checksum !== slot.expected.checksum) return response(422)
  files.set(slot.key, { file, checksum })
  return response(204)
}
