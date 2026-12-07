import { createHash } from 'node:crypto'
import { FieldValue, Timestamp } from 'firebase-admin/firestore'
import type { Firestore } from 'firebase-admin/firestore'
import { CART_DOCUMENT_VERSION, CART_WRITE_WINDOW_MS } from '../src/constants/cart.js'
import { readCartFields } from '../src/data/documents.js'
import { documentId, record } from '../src/utils/checkout-validation.js'
import { parseCartWrite } from '../src/utils/cart-write.js'
import { OrderError } from './order-errors.js'

const MAX_RECENT_WRITES = 64
const CLOCK_TOLERANCE_MS = 30_000

export async function writeCart(db: Firestore, uid: string, body: unknown, now = Date.now()) {
  const change = parseCartWrite(body)
  if (!documentId(uid) || !change) throw new OrderError(400, 'invalid-cart')
  if (change.startedAt > now + CLOCK_TOLERANCE_MS || change.startedAt <= now - CART_WRITE_WINDOW_MS)
    throw new OrderError(409, 'cart-write-expired')
  const digest = createHash('sha256').update(JSON.stringify(change)).digest('hex')
  const ref = db.collection('carts').doc(uid)
  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref)
    const data = snapshot.data()
    const fields = snapshot.exists ? readCartFields(uid, data) : null
    if (fields && !(fields.updatedAt instanceof Timestamp))
      throw new OrderError(409, 'invalid-cart')
    const items = fields?.items ?? []
    const saved: unknown = data?.writes
    const recent = Array.isArray(saved)
      ? (saved as unknown[]).filter(
          (entry): entry is { id: string; startedAt: number; digest: string } =>
            record(entry) &&
            typeof entry.id === 'string' &&
            typeof entry.digest === 'string' &&
            typeof entry.startedAt === 'number' &&
            entry.startedAt > now - CART_WRITE_WINDOW_MS,
        )
      : []
    const prior = recent.find(({ id }) => id === change.id)
    if (prior) {
      if (prior.digest !== digest) throw new OrderError(409, 'cart-write-conflict')
      return { items }
    }
    const revision: unknown = data?.updatedAt
    const current =
      revision instanceof Timestamp ? revision.seconds + ':' + revision.nanoseconds : null
    if (current !== change.revision) throw new OrderError(409, 'cart-revision-changed')
    if (recent.length >= MAX_RECENT_WRITES) throw new OrderError(429, 'cart-write-limit')
    transaction.set(ref, {
      userId: uid,
      version: CART_DOCUMENT_VERSION,
      items: change.items,
      updatedAt: FieldValue.serverTimestamp(),
      writes: [...recent, { id: change.id, startedAt: change.startedAt, digest }],
    })
    return { items: change.items }
  })
}
