// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { FirebaseError, initializeApp, deleteApp } from 'firebase/app'
import {
  collection,
  getDoc,
  getDocs,
  getDocsFromServer,
  getDocFromServer,
  getFirestore,
  limit,
  orderBy,
  query,
  queryEqual,
  where,
} from 'firebase/firestore'
import type { DocumentData, QueryDocumentSnapshot, QuerySnapshot } from 'firebase/firestore'

import { getProduct, listHomeShelf, listProducts } from '../../services/product.service'
import { getCart, saveCart, updateCart } from '../../services/cart.service'
import { getUserProfile, updateUserProfile } from '../../services/user.service'
import { listAdminOrders, listMyOrders } from '../../services/order.service'

const state = vi.hoisted(() => ({
  user: null as null | {
    uid: string
    getIdToken?: () => Promise<string>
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
  getDocFromServer: vi.fn(),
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
  get() {
    return undefined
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
    state.user = {
      uid: 'alice',
      getIdToken: async () => 'local.token.value',
      getIdTokenResult: async () => ({ claims: {} }),
    }
    await expect(getUserProfile('bob')).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(saveCart('bob', [])).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(updateUserProfile({ displayName: '  ' })).rejects.toMatchObject({
      code: 'invalid-profile',
    })
    vi.mocked(getDocFromServer, { partial: true }).mockResolvedValueOnce(new SnapshotFixture())
    const api = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json({ items: [] }))
    await expect(saveCart('alice', [])).resolves.toBeUndefined()
    expect(api).toHaveBeenCalledWith('/api/cart', expect.objectContaining({ method: 'PATCH' }))
    expect(JSON.parse(String(api.mock.calls[0][1]?.body))).toMatchObject({
      items: [],
      revision: null,
    })
  })

  it('fetches only the four active entries the home shelf renders', async () => {
    vi.mocked(getDocsFromServer, { partial: true }).mockResolvedValueOnce({ docs: [] })
    await expect(listHomeShelf('featured')).resolves.toEqual([])
    const [actual] = vi.mocked(getDocsFromServer).mock.calls[0]
    expect(
      queryEqual(
        actual,
        query(
          collection(db, 'products'),
          where('active', '==', true),
          where('featured', '==', true),
          limit(4),
        ),
      ),
    ).toBe(true)
  })

  it('reuses the exact cart command after losing a response and rebases when the server rejects the revision', async () => {
    state.user = {
      uid: 'alice',
      getIdToken: async () => 'local.token.value',
      getIdTokenResult: async () => ({ claims: {} }),
    }
    vi.mocked(getDocFromServer, { partial: true }).mockResolvedValue(new SnapshotFixture())
    const api = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new TypeError('connection lost'))
      .mockResolvedValueOnce(Response.json({ items: [] }))
      .mockResolvedValueOnce(Response.json({ code: 'cart-revision-changed' }, { status: 409 }))
      .mockResolvedValueOnce(Response.json({ items: [] }))
    const clear = () => []
    await expect(updateCart('alice', clear)).rejects.toMatchObject({ code: 'unexpected' })
    await expect(updateCart('alice', clear)).resolves.toEqual([])
    expect(api.mock.calls[0][1]?.body).toEqual(api.mock.calls[1][1]?.body)
    expect(getDocFromServer).toHaveBeenCalledTimes(1)
    await expect(updateCart('alice', clear)).resolves.toEqual([])
    expect(api.mock.calls[2][1]?.body).not.toEqual(api.mock.calls[3][1]?.body)
    expect(getDocFromServer).toHaveBeenCalledTimes(3)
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
