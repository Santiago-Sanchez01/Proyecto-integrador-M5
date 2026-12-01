// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { FirebaseError, initializeApp, deleteApp } from 'firebase/app'
import {
  collection,
  getDoc,
  getDocs,
  getDocsFromServer,
  getFirestore,
  limit,
  orderBy,
  query,
  queryEqual,
  setDoc,
  where,
} from 'firebase/firestore'
import type { DocumentData, QueryDocumentSnapshot, QuerySnapshot } from 'firebase/firestore'

import { getProduct, listProducts } from '../../services/product.service'
import { getCart, saveCart } from '../../services/cart.service'
import { getUserProfile, updateUserProfile } from '../../services/user.service'
import { listAdminOrders, listMyOrders } from '../../services/order.service'

const state = vi.hoisted(() => ({
  user: null as null | {
    uid: string
    getIdTokenResult: () => Promise<{ claims: { admin?: boolean } }>
  },
}))
let db: ReturnType<typeof getFirestore>

vi.mock('../../config/firebase', () => ({
  get db() {
    return db
  },
  auth: {
    get currentUser() {
      return state.user
    },
  },
}))
vi.mock('firebase/firestore', async (importOriginal) => ({
  ...(await importOriginal<typeof import('firebase/firestore')>()),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  getDocsFromServer: vi.fn(),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
}))

beforeAll(() => {
  db = getFirestore(initializeApp({ projectId: 'demo-comic-vault' }, 'service-unit'))
})
afterAll(() => deleteApp(db.app))

class SnapshotFixture {
  id = 'valid'
  found = false

  exists(): this is this & QueryDocumentSnapshot<unknown, DocumentData> {
    return this.found
  }

  data() {
    return { stock: -1 }
  }
}
describe('Firebase service boundaries', () => {
  it('returns null for an authorized missing document and explains failures', async () => {
    vi.mocked(getDoc).mockRejectedValueOnce(new FirebaseError('permission-denied', 'fixture'))
    await expect(getProduct('valid')).rejects.toMatchObject({ code: 'permission-denied' })
    vi.mocked(getDoc, { partial: true }).mockResolvedValueOnce(new SnapshotFixture())
    await expect(getProduct('valid')).resolves.toBeNull()
    await expect(getProduct('a/b')).rejects.toMatchObject({ code: 'invalid-id' })
    vi.mocked(getDoc, { partial: true }).mockResolvedValueOnce(
      Object.assign(new SnapshotFixture(), { found: true }),
    )
    await expect(getProduct('valid')).rejects.toMatchObject({ code: 'invalid-document' })
  })

  it('constrains catalog queries to active products with a read-ahead and normalized prefix', async () => {
    const empty = { docs: [], size: 0 } satisfies Pick<QuerySnapshot, 'docs' | 'size'>
    vi.mocked(getDocsFromServer, { partial: true }).mockResolvedValueOnce(empty)
    await expect(listProducts({ by: 'prefix', value: '  MÁF ' })).resolves.toEqual({
      products: [],
      nextCursor: null,
    })
    const actual = vi.mocked(getDocsFromServer).mock.calls[0][0]
    expect(
      queryEqual(
        actual,
        query(
          collection(db, 'products'),
          where('active', '==', true),
          orderBy('nameNormalized'),
          where('nameNormalized', '>=', 'maf'),
          where('nameNormalized', '<', 'mag'),
          limit(13),
        ),
      ),
    ).toBe(true)
    await expect(
      listProducts({ by: 'category', category: 'comics', subcategory: 'statues' }),
    ).rejects.toMatchObject({ code: 'invalid-filter' })
  })

  it('keeps profile and cart operations tied to the current Firebase account', async () => {
    state.user = null
    await expect(getCart('alice')).rejects.toMatchObject({ code: 'unauthenticated' })
    state.user = { uid: 'alice', getIdTokenResult: async () => ({ claims: {} }) }
    await expect(getUserProfile('bob')).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(saveCart('bob', [])).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(updateUserProfile({ displayName: '  ' })).rejects.toMatchObject({
      code: 'invalid-profile',
    })
    await expect(saveCart('alice', [])).resolves.toBeUndefined()
    expect(vi.mocked(setDoc).mock.calls[0][1]).toMatchObject({ userId: 'alice', items: [] })
  })

  it('filters customer orders by authenticated UID and checks the administrator claim', async () => {
    state.user = { uid: 'alice', getIdTokenResult: async () => ({ claims: {} }) }
    vi.mocked(getDocs, { partial: true }).mockResolvedValue({ docs: [] })
    await expect(listMyOrders()).resolves.toEqual([])
    expect(
      queryEqual(
        vi.mocked(getDocs).mock.calls[0][0],
        query(
          collection(db, 'orders'),
          where('userId', '==', 'alice'),
          orderBy('createdAt', 'desc'),
          limit(50),
        ),
      ),
    ).toBe(true)
    await expect(listAdminOrders()).rejects.toMatchObject({ code: 'permission-denied' })
    state.user = { uid: 'admin', getIdTokenResult: async () => ({ claims: { admin: true } }) }
    await expect(listAdminOrders({ status: 'processing', userId: 'alice' })).resolves.toEqual([])
    expect(
      queryEqual(
        vi.mocked(getDocs).mock.calls[1][0],
        query(
          collection(db, 'orders'),
          where('userId', '==', 'alice'),
          where('status', '==', 'processing'),
          orderBy('createdAt', 'desc'),
          limit(50),
        ),
      ),
    ).toBe(true)
  })
})
