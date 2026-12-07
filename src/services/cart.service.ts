import { collection, getDocFromServer, onSnapshot, Timestamp } from 'firebase/firestore'
import { db } from '../config/firebase'
import { cleanDocument, readCart, validateCartItems } from '../data/documents'
import {
  DataServiceError,
  decodeSnapshot,
  documentRef,
  requireUser,
  runDataOperation,
} from '../data/firestore'
import type { CartItem } from '../types'
import type { CartWrite } from '../utils/cart-write'
import { record } from '../utils/checkout-validation'

const carts = () => collection(db, 'carts')
type CartOperation = (items: CartItem[]) => CartItem[]
const pending = new WeakMap<CartOperation, { uid: string; write: CartWrite }>()

const revisionOf = (value: unknown) =>
  value instanceof Timestamp ? value.seconds + ':' + value.nanoseconds : null

export function getCheckoutCartRevision(uid: string, expected: readonly CartItem[]) {
  return runDataOperation(async () => {
    requireUser(uid)
    const snapshot = await getDocFromServer(documentRef(carts(), uid))
    if (!snapshot.exists()) return null
    const cart = decodeSnapshot(snapshot, readCart)
    const revision = revisionOf(snapshot.get('updatedAt'))
    if (
      !revision ||
      cart.items.length !== expected.length ||
      expected.some(
        (item) =>
          !cart.items.some(
            (current) => current.productId === item.productId && current.quantity === item.quantity,
          ),
      )
    )
      return null
    return revision
  })
}

function snapshotItems(items: CartItem[]) {
  const cleaned = cleanDocument(items)
  if (!validateCartItems(cleaned)) throw new DataServiceError('invalid-cart')
  // Persist only the cart snapshot fields, even when callers supply a wider object.
  return cleaned.map(
    ({ productId, name, category, image, unitPriceInCents, currency, quantity, stock }) => ({
      productId,
      name,
      category,
      unitPriceInCents,
      currency,
      quantity,
      stock,
      image: image && {
        url: image.url,
        alt: image.alt,
        ...(image.storageKey === undefined ? {} : { storageKey: image.storageKey }),
      },
    }),
  )
}

export const getCart = (uid: string) =>
  runDataOperation(async () => {
    requireUser(uid)
    const snapshot = await getDocFromServer(documentRef(carts(), uid))
    return snapshot.exists() ? decodeSnapshot(snapshot, readCart) : null
  })

export function watchCart(uid: string, receive: (items: CartItem[]) => void, fail: () => void) {
  requireUser(uid)
  return onSnapshot(
    documentRef(carts(), uid),
    { includeMetadataChanges: true },
    (snapshot) => {
      if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return
      try {
        receive(snapshot.exists() ? decodeSnapshot(snapshot, readCart).items : [])
      } catch {
        fail()
      }
    },
    fail,
  )
}

export async function saveCart(uid: string, items: CartItem[]) {
  await updateCart(uid, () => items)
}

export function updateCart(uid: string, update: CartOperation) {
  return runDataOperation(async () => {
    requireUser(uid)
    const reference = documentRef(carts(), uid)
    for (let tries = 0; tries < 5; tries++) {
      let request = pending.get(update)
      if (request && request.uid !== uid) throw new DataServiceError('permission-denied')
      if (!request) {
        const snapshot = await getDocFromServer(reference)
        const items = snapshot.exists() ? decodeSnapshot(snapshot, readCart).items : []
        const next = update(items)
        if (next === items) return items
        request = {
          uid,
          write: {
            id: crypto.randomUUID(),
            startedAt: Date.now(),
            revision: revisionOf(snapshot.get('updatedAt')),
            items: snapshotItems(next),
          },
        }
        pending.set(update, request)
      }
      const token = await requireUser(uid).getIdToken()
      const response = await fetch('/api/cart', {
        method: 'PATCH',
        headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
        body: JSON.stringify(request.write),
        signal: AbortSignal.timeout(12_000),
      })
      const payload: unknown = await response.json()
      if (response.status === 409 && record(payload) && payload.code === 'cart-revision-changed') {
        pending.delete(update)
        continue
      }
      if (!response.ok || !record(payload) || !validateCartItems(payload.items)) {
        throw new DataServiceError(
          record(payload) && typeof payload.code === 'string' ? payload.code : 'cart-unavailable',
        )
      }
      pending.delete(update)
      return payload.items
    }
    throw new DataServiceError('cart-revision-changed')
  })
}

export const clearCart = (uid: string) => saveCart(uid, [])
