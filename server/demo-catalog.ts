import { createHash, randomUUID } from 'node:crypto'
import { IMAGE_LIMIT, UPLOAD_SECONDS } from '../src/utils/catalog-image.js'
import type { CatalogStorage, UploadFields } from './catalog-uploads.js'
import { readImageBytes } from './catalog-stream.js'
import { serveCatalogMedia } from './catalog-media.js'
import { OrderError } from './order-errors.js'

const slots = new Map<string, { key: string; expected: UploadFields; expiresAt: number }>()
const staging = new Map<string, Uint8Array>()
const published = new Map<string, Uint8Array>()
const root = '/api/admin/mock-media'

export const demoCatalog: CatalogStorage = {
  async presign(key, expected) {
    for (const [id, slot] of slots)
      if (Date.now() > slot.expiresAt + 300000) {
        slots.delete(id)
        staging.delete(slot.key)
      }
    const id = randomUUID()
    slots.set(id, { key, expected, expiresAt: Date.now() + UPLOAD_SECONDS * 1000 })
    return root + '/' + id
  },
  async readStaged(key) {
    const bytes = staging.get(key)
    if (!bytes) throw new OrderError(404, 'upload-not-found')
    return bytes.slice()
  },
  async publish(key, bytes) {
    const existing = published.get(key)
    if (existing && !Buffer.from(existing).equals(bytes))
      throw new OrderError(409, 'upload-conflict')
    if (!existing) published.set(key, bytes.slice())
  },
  async readPublished(key) {
    const bytes = published.get(key)
    if (!bytes) throw new OrderError(404, 'upload-not-found')
    return bytes.slice()
  },
}

export const demoPublishedMedia = serveCatalogMedia(() => demoCatalog)

export async function demoMedia(request: Request) {
  if (request.method !== 'PUT') return new Response(null, { status: 405 })
  const id = new URL(request.url).pathname.slice(root.length + 1)
  const slot = slots.get(id)
  if (!slot || Date.now() > slot.expiresAt) return new Response(null, { status: 403 })
  if (request.headers.get('content-type') !== slot.expected.mime)
    return new Response(null, { status: 422 })
  try {
    const bytes = await readImageBytes(request.body, slot.expected.size, IMAGE_LIMIT)
    if (createHash('sha256').update(bytes).digest('base64') !== slot.expected.checksum)
      return new Response(null, { status: 422 })
    staging.set(slot.key, bytes)
    return new Response(null, { status: 204 })
  } catch {
    return new Response(null, { status: 422 })
  }
}
