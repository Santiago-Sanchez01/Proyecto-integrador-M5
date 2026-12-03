import {
  collection,
  getDocFromServer,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
} from 'firebase/firestore'
import { db } from '../config/firebase'
import { cleanDocument, readCart, validateCartItems } from '../data/documents'
import {
  DataServiceError,
  decodeSnapshot,
  documentRef,
  readOne,
  requireUser,
  runDataOperation,
} from '../data/firestore'
import type { CartItem } from '../types'

const carts = () => collection(db, 'carts')

export function getCheckoutCartRevision(uid: string, expected: readonly CartItem[]) {
  return runDataOperation(async () => {
    requireUser(uid)
    const snapshot = await getDocFromServer(documentRef(carts(), uid))
    if (!snapshot.exists()) return null
    const cart = decodeSnapshot(snapshot, readCart)
    const revision: unknown = snapshot.get('updatedAt')
    if (
      !(revision instanceof Timestamp) ||
      cart.items.length !== expected.length ||
      expected.some(
        (item) =>
          !cart.items.some(
            (current) => current.productId === item.productId && current.quantity === item.quantity,
          ),
      )
    )
      return null
    return revision.seconds + ':' + revision.nanoseconds
  })
}

function cartFields(uid: string, items: CartItem[]) {
  const cleaned = cleanDocument(items)
  if (!validateCartItems(cleaned)) throw new DataServiceError('invalid-cart')
  // Persist only the cart snapshot fields, even when callers supply a wider object.
  return {
    userId: uid,
    items: cleaned.map(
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
    ),
    updatedAt: serverTimestamp(),
  }
}

export const getCart = (uid: string) =>
  runDataOperation(() => {
    requireUser(uid)
    return readOne(carts(), uid, readCart)
  })

export const saveCart = (uid: string, items: CartItem[]) =>
  runDataOperation(() => {
    requireUser(uid)
    return setDoc(documentRef(carts(), uid), cartFields(uid, items))
  })

export function updateCart(uid: string, update: (items: CartItem[]) => CartItem[]) {
  return runDataOperation(async () => {
    requireUser(uid)
    const reference = documentRef(carts(), uid)
    return runTransaction(db, async (transaction) => {
      const snapshot = await transaction.get(reference)
      const items = snapshot.exists() ? decodeSnapshot(snapshot, readCart).items : []
      // Firestore may retry this callback. The caller's update must be pure.
      const next = update(items)
      requireUser(uid)
      if (next !== items) transaction.set(reference, cartFields(uid, next))
      return next
    })
  })
}

export const clearCart = (uid: string) => saveCart(uid, [])
