import {
  collection,
  doc,
  getDocsFromServer,
  limit,
  onSnapshot,
  query,
  runTransaction,
} from 'firebase/firestore'
import { db } from '../config/firebase'
import { WISHLIST_LIMIT, wishlistId, wishlistIds } from '../reducers/wishlistReducer'

const items = (uid: string) => collection(db, 'users', uid, 'wishlist')
const bounded = (uid: string) => query(items(uid), limit(WISHLIST_LIMIT))

export async function readWishlist(uid: string) {
  return wishlistIds((await getDocsFromServer(bounded(uid))).docs.map(({ id }) => id))
}

export function watchWishlist(uid: string, receive: (ids: string[]) => void, fail: () => void) {
  return onSnapshot(
    bounded(uid),
    { includeMetadataChanges: true },
    (snapshot) => {
      if (!snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites) {
        receive(wishlistIds(snapshot.docs.map(({ id }) => id)))
      }
    },
    fail,
  )
}

export function saveWishlistItems(uid: string, ids: readonly string[], saved: boolean) {
  if (!ids.every(wishlistId) || ids.length > WISHLIST_LIMIT) throw new Error('Invalid wishlist IDs')
  if (!ids.length) return Promise.resolve()
  return runTransaction(db, async (transaction) => {
    const refs = ids.map((id) => doc(items(uid), id))
    const snapshots = await Promise.all(refs.map((ref) => transaction.get(ref)))
    for (const snapshot of snapshots) {
      if (saved && !snapshot.exists()) transaction.set(snapshot.ref, { productId: snapshot.id })
      if (!saved && snapshot.exists()) transaction.delete(snapshot.ref)
    }
  })
}
