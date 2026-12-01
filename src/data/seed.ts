import { collection, doc, runTransaction, serverTimestamp } from 'firebase/firestore'
import type { Firestore } from 'firebase/firestore'
import { createSeedCatalog } from './catalog'
import { productDocument } from './documents'

export function seedCatalog(db: Firestore) {
  const entries = createSeedCatalog().map((product) => ({
    reference: doc(collection(db, 'products'), product.id),
    value: productDocument(product),
  }))
  if (
    entries.length !== 30 ||
    new Set(entries.map(({ reference }) => reference.id)).size !== entries.length
  ) {
    throw new Error('Invalid seed catalog')
  }
  return runTransaction(db, async (transaction) => {
    const snapshots = await Promise.all(entries.map(({ reference }) => transaction.get(reference)))
    const missing = entries.filter((_, index) => !snapshots[index]?.exists())
    for (const { reference, value } of missing) {
      transaction.set(reference, {
        ...value,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    }
    return { created: missing.length, skipped: entries.length - missing.length }
  })
}
