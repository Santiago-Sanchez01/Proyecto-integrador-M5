import {
  collection,
  documentId,
  getCountFromServer,
  getDocFromServer,
  getDocsFromServer,
  limit,
  orderBy,
  query,
  startAfter,
  Timestamp,
  where,
} from 'firebase/firestore'
import type { QueryConstraint, QueryDocumentSnapshot } from 'firebase/firestore'
import { db } from '../config/firebase'
import { readOrder, readProduct } from '../data/documents'
import { DataServiceError, decodeSnapshot, documentRef, requireUser } from '../data/firestore'
import { ORDER_STATUSES } from '../constants/orders'
import type { Order, OrderStatus, Product, ProductCategory } from '../types'
import { normalizeSearchText } from '../utils/search.utils'

const PAGE_SIZE = 12
const products = () => collection(db, 'products')
const orders = () => collection(db, 'orders')
export async function requireAdmin() {
  if ((await requireUser().getIdTokenResult()).claims.admin !== true)
    throw new DataServiceError('permission-denied')
}
export interface AdminCursor {
  snapshot: QueryDocumentSnapshot
  key: string
}
async function page<T>(
  collectionRef: ReturnType<typeof products>,
  clauses: QueryConstraint[],
  key: string,
  map: (id: string, value: unknown) => T,
  cursor?: AdminCursor,
) {
  await requireAdmin()
  if (cursor && cursor.key !== key) throw new DataServiceError('invalid-cursor')
  const found = await getDocsFromServer(
    query(
      collectionRef,
      ...clauses,
      ...(cursor ? [startAfter(cursor.snapshot)] : []),
      limit(PAGE_SIZE + 1),
    ),
  )
  const documents = found.docs.slice(0, PAGE_SIZE)
  const last = documents[documents.length - 1]
  return {
    items: documents.map((entry) => decodeSnapshot(entry, map)),
    next: last && found.size > PAGE_SIZE ? { snapshot: last, key } : undefined,
  }
}
export type AdminProductFilter = { category?: ProductCategory; active?: boolean; search: string }
export function listCatalog(filter: AdminProductFilter, cursor?: AdminCursor) {
  const clauses: QueryConstraint[] = []
  if (filter.category) clauses.push(where('category', '==', filter.category))
  if (filter.active !== undefined) clauses.push(where('active', '==', filter.active))
  const prefix = normalizeSearchText(filter.search.trim())
  if (prefix) {
    clauses.push(where('nameNormalized', '>=', prefix))
    const points = Array.from(prefix)
    while (points.length) {
      const last = points.pop()?.codePointAt(0)
      if (last !== undefined && last < 0x10ffff) {
        clauses.push(
          where(
            'nameNormalized',
            '<',
            points.join('') + String.fromCodePoint(last === 0xd7ff ? 0xe000 : last + 1),
          ),
        )
        break
      }
    }
  }
  clauses.push(orderBy('nameNormalized'), orderBy(documentId()))
  return page<Product>(
    products(),
    clauses,
    JSON.stringify([filter.category, filter.active, prefix]),
    readProduct,
    cursor,
  )
}
export function listOrders(status?: OrderStatus, cursor?: AdminCursor) {
  const clauses: QueryConstraint[] = status ? [where('status', '==', status)] : []
  clauses.push(orderBy('createdAt', 'desc'), orderBy(documentId(), 'desc'))
  return page<Order>(orders(), clauses, status ?? 'all', readOrder, cursor)
}
export interface ProductRevision {
  seconds: number
  nanoseconds: number
  stock: number
}
export async function getCatalogEntry(id: string) {
  await requireAdmin()
  const snap = await getDocFromServer(documentRef(products(), id))
  if (!snap.exists()) return null
  const product = decodeSnapshot(snap, readProduct)
  const timestamp: unknown = snap.get('updatedAt')
  if (!(timestamp instanceof Timestamp)) throw new DataServiceError('invalid-document')
  return {
    product,
    revision: {
      seconds: timestamp.seconds,
      nanoseconds: timestamp.nanoseconds,
      stock: product.stock,
    },
  }
}
export async function getAdminOrder(id: string) {
  await requireAdmin()
  const snap = await getDocFromServer(documentRef(orders(), id))
  return snap.exists() ? decodeSnapshot(snap, readOrder) : null
}
const count = async (ref: ReturnType<typeof products>, ...clauses: QueryConstraint[]) =>
  (await getCountFromServer(query(ref, ...clauses))).data().count
export async function loadAnalytics() {
  await requireAdmin()
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  const [active, inactive, out, low, statusCounts, recent, completed] = await Promise.all([
    count(products(), where('active', '==', true)),
    count(products(), where('active', '==', false)),
    count(products(), where('stock', '==', 0)),
    count(products(), where('stock', '>=', 1), where('stock', '<=', 5)),
    Promise.all(
      Object.values(ORDER_STATUSES).map(async (status) => ({
        status,
        count: await count(orders(), where('status', '==', status)),
      })),
    ),
    getDocsFromServer(query(orders(), orderBy('createdAt', 'desc'), limit(5))),
    getDocsFromServer(
      query(
        orders(),
        where('status', '==', 'completed'),
        where('createdAt', '>=', since),
        orderBy('createdAt', 'desc'),
        limit(401),
      ),
    ),
  ])
  return {
    active,
    inactive,
    out,
    low,
    statusCounts,
    recent: recent.docs.map((entry) => decodeSnapshot(entry, readOrder)),
    completed: completed.docs.slice(0, 400).map((entry) => decodeSnapshot(entry, readOrder)),
    truncated: completed.size > 400,
  }
}
