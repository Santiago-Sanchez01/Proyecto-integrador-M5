import {
  collection,
  getDocFromServer,
  getDocsFromServer,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  startAfter,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import type { QueryConstraint, QueryDocumentSnapshot } from 'firebase/firestore'
import { FirebaseError } from 'firebase/app'
import { db } from '../config/firebase'
import { SUBCATEGORIES_BY_CATEGORY } from '../constants/categories'
import { productDocument, readProduct } from '../data/documents'
import {
  DataServiceError,
  decodeSnapshot,
  documentRef,
  readOne,
  runDataOperation,
} from '../data/firestore'
import type { Product, ProductCategory, ProductSubcategory } from '../types'
import { normalizeSearchText } from '../utils/search.utils'

export const PRODUCT_PAGE_SIZE = 12

export type ProductFilter =
  | { by: 'category'; category: ProductCategory; subcategory?: ProductSubcategory }
  | { by: 'featured' | 'recent' }
  | { by: 'character' | 'collection' | 'publisher' | 'prefix'; value: string }

export interface ProductCursor {
  readonly snapshot: QueryDocumentSnapshot
  readonly queryKey: string
}

const products = () => collection(db, 'products')

export const getProduct = (id: string) =>
  runDataOperation(() => readOne(products(), id, readProduct))

export function getActiveProductsByIds(ids: readonly string[]) {
  return runDataOperation(async () => {
    const collectionRef = products()
    const reads = await Promise.all(
      [...new Set(ids)].map(async (id) => {
        try {
          const snapshot = await getDocFromServer(documentRef(collectionRef, id))
          return { product: snapshot.exists() ? decodeSnapshot(snapshot, readProduct) : null }
        } catch (error) {
          if (!(error instanceof FirebaseError) || error.code !== 'permission-denied') throw error
          return { product: null, denied: true }
        }
      }),
    )
    // Preserve the cart if the catalog itself is inaccessible.
    if (reads.some((entry) => entry.denied)) {
      await getDocsFromServer(query(collectionRef, where('active', '==', true), limit(1)))
    }
    return reads.flatMap(({ product }) => (product?.active ? [product] : []))
  })
}

function filters(filter: ProductFilter | undefined): QueryConstraint[] {
  if (!filter) return []
  switch (filter.by) {
    case 'category': {
      const constraints = [where('category', '==', filter.category)]
      if (filter.subcategory) {
        const allowed: readonly string[] = SUBCATEGORIES_BY_CATEGORY[filter.category]
        if (!allowed.includes(filter.subcategory)) throw new DataServiceError('invalid-filter')
        constraints.push(where('subcategory', '==', filter.subcategory))
      }
      return constraints
    }
    case 'featured':
      return [where('featured', '==', true)]
    case 'recent':
      return [orderBy('createdAt', 'desc')]
    case 'character':
      return [where('characterIds', 'array-contains', filter.value)]
    case 'collection':
      return [where('collectionIds', 'array-contains', filter.value)]
    case 'publisher':
      return [where('specifications.publisher', '==', filter.value)]
    case 'prefix': {
      const prefix = filter.value
      if (!prefix) return []
      // Find the next Unicode prefix, including names containing supplementary characters.
      const codePoints = Array.from(prefix)
      while (codePoints.length) {
        const last = codePoints.pop()?.codePointAt(0)
        if (last !== undefined && last < 0x10ffff) {
          const next = last === 0xd7ff ? 0xe000 : last + 1
          return [
            orderBy('nameNormalized'),
            where('nameNormalized', '>=', prefix),
            where('nameNormalized', '<', codePoints.join('') + String.fromCodePoint(next)),
          ]
        }
      }
      return [orderBy('nameNormalized'), where('nameNormalized', '>=', prefix)]
    }
  }
}

export function listProducts(filter?: ProductFilter, cursor?: ProductCursor) {
  return runDataOperation(async () => {
    const normalizedFilter =
      filter?.by === 'prefix'
        ? { by: 'prefix' as const, value: normalizeSearchText(filter.value) }
        : filter
    const queryKey = JSON.stringify(
      normalizedFilter ? Object.entries(normalizedFilter).sort() : null,
    )
    if (cursor && cursor.queryKey !== queryKey) throw new DataServiceError('invalid-cursor')
    const constraints = [where('active', '==', true), ...filters(normalizedFilter)]
    if (cursor) constraints.push(startAfter(cursor.snapshot))
    const snapshot = await getDocsFromServer(
      query(products(), ...constraints, limit(PRODUCT_PAGE_SIZE + 1)),
    )
    const page = snapshot.docs.slice(0, PRODUCT_PAGE_SIZE)
    const last = page[page.length - 1]
    return {
      products: page.map((entry) => decodeSnapshot(entry, readProduct)),
      nextCursor: snapshot.size > PRODUCT_PAGE_SIZE && last ? { snapshot: last, queryKey } : null,
    }
  })
}

export function listHomeShelf(by: 'recent' | 'featured') {
  return runDataOperation(async () => {
    const snapshot = await getDocsFromServer(
      query(products(), where('active', '==', true), ...filters({ by }), limit(4)),
    )
    return snapshot.docs.map((entry) => decodeSnapshot(entry, readProduct))
  })
}

export function createProduct(product: Product) {
  return runDataOperation(async () => {
    const value = productDocument(product)
    const reference = documentRef(products(), product.id)
    await runTransaction(db, async (transaction) => {
      if ((await transaction.get(reference)).exists()) throw new DataServiceError('already-exists')
      transaction.set(reference, {
        ...value,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    })
  })
}

export function updateProduct(product: Product) {
  return runDataOperation(async () => {
    const value = productDocument(product)
    const reference = documentRef(products(), product.id)
    await runTransaction(db, async (transaction) => {
      const snapshot = await transaction.get(reference)
      if (!snapshot.exists()) throw new DataServiceError('not-found')
      const createdAt: unknown = snapshot.get('createdAt')
      const updatedAt: unknown = snapshot.get('updatedAt')
      if (!(createdAt instanceof Timestamp) || !(updatedAt instanceof Timestamp)) {
        throw new DataServiceError('invalid-document')
      }
      if (updatedAt.toDate().getTime() !== product.updatedAt.getTime()) {
        throw new DataServiceError('conflict')
      }
      transaction.set(reference, { ...value, createdAt, updatedAt: serverTimestamp() })
    })
  })
}

export const deactivateProduct = (id: string) =>
  runDataOperation(() =>
    updateDoc(documentRef(products(), id), { active: false, updatedAt: serverTimestamp() }),
  )

export const deleteProduct = deactivateProduct
