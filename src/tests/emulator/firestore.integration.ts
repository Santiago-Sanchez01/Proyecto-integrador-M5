import { afterAll, describe, expect, it, vi } from 'vitest'
import { deleteApp, initializeApp } from 'firebase/app'
import {
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocsFromServer,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { createSeedCatalog } from '../../data/catalog'
import { productDocument, readProduct } from '../../data/documents'
import { seedCatalog } from '../../data/seed'
import { createCartItem } from '../../utils/cart.utils'
import { getActiveProductsByIds, listProducts } from '../../services/product.service'

vi.mock('../../config/firebase', () => ({
  get db() {
    return publicDb
  },
  auth: { currentUser: null },
}))

const projectId = 'demo-comic-vault'
const apps: ReturnType<typeof initializeApp>[] = []
function client(name: string, token?: { sub: string; admin?: boolean; email?: string }) {
  const app = initializeApp({ projectId }, name)
  apps.push(app)
  const db = getFirestore(app)
  connectFirestoreEmulator(db, '127.0.0.1', 8080, token ? { mockUserToken: token } : {})
  return db
}

const publicDb = client('public-test')
const adminDb = client('admin-test', { sub: 'rules-admin', admin: true })
const alice = client('alice-test', { sub: 'rules-alice', email: 'alice@example.com' })
const bob = client('bob-test', { sub: 'rules-bob', email: 'bob@example.com' })
const seedProduct = createSeedCatalog()[0]

afterAll(() => Promise.all(apps.map((app) => deleteApp(app))))

describe('Firestore rules and persistence against the local emulator', () => {
  it('isolates wishlist items and validates the bounded query and document shape', async () => {
    const path = 'users/rules-alice/wishlist'
    const item = doc(alice, path, 'title')
    await expect(setDoc(item, { productId: 'title' })).resolves.toBeUndefined()
    await expect(
      getDocsFromServer(query(collection(alice, path), limit(60))),
    ).resolves.toMatchObject({ size: 1 })
    await expect(getDocsFromServer(collection(alice, path))).rejects.toMatchObject({
      code: 'permission-denied',
    })
    await expect(
      getDocsFromServer(query(collection(alice, path), limit(61))),
    ).rejects.toMatchObject({ code: 'permission-denied' })
    for (const db of [publicDb, bob, adminDb]) {
      await expect(getDocFromServer(doc(db, path, 'title'))).rejects.toMatchObject({
        code: 'permission-denied',
      })
      await expect(getDocsFromServer(query(collection(db, path), limit(60)))).rejects.toMatchObject(
        { code: 'permission-denied' },
      )
      await expect(
        setDoc(doc(db, path, 'private'), { productId: 'private' }),
      ).rejects.toMatchObject({
        code: 'permission-denied',
      })
      await expect(deleteDoc(doc(db, path, 'title'))).rejects.toMatchObject({
        code: 'permission-denied',
      })
    }
    await expect(updateDoc(item, { productId: 'title' })).rejects.toMatchObject({
      code: 'permission-denied',
    })
    await expect(
      setDoc(doc(alice, path, 'a'.repeat(129)), { productId: 'a'.repeat(129) }),
    ).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(setDoc(doc(alice, path, 'bad'), { productId: 'wrong' })).rejects.toMatchObject({
      code: 'permission-denied',
    })
    await expect(
      setDoc(doc(alice, path, 'extra'), { productId: 'extra', price: 10 }),
    ).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(deleteDoc(item)).resolves.toBeUndefined()
  })
  it('validates catalog writes and allows public queries constrained to active products', async () => {
    const payload = {
      ...productDocument(seedProduct),
      specifications: {
        ...seedProduct.specifications,
        pageCount: 150,
        isbn: '9780000000000',
        publicationYear: 2000,
      },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }
    const inactive = doc(adminDb, 'products', 'rules-inactive')
    const images = Array.from({ length: 4 }, (_, index) => ({
      url: '/images/catalog-placeholder.svg',
      alt: 'Imagen provisoria ' + index,
    }))
    if (!(await getDocFromServer(inactive)).exists()) {
      await setDoc(inactive, { ...payload, active: false, images })
    } else {
      await updateDoc(inactive, { active: false, images, updatedAt: serverTimestamp() })
    }
    await expect(
      updateDoc(inactive, { images: [...images, images[0]], updatedAt: serverTimestamp() }),
    ).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(
      updateDoc(inactive, {
        images: [{ url: '/api/%63atalog-media/forged.webp', alt: 'No verificada' }],
        updatedAt: serverTimestamp(),
      }),
    ).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(deleteDoc(inactive)).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(
      setDoc(doc(alice, 'products', 'rules-unprivileged'), payload),
    ).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(
      setDoc(doc(adminDb, 'products', 'rules-invalid'), { ...payload, priceInCents: 10.1 }),
    ).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(
      getDocFromServer(doc(publicDb, 'products', 'rules-inactive')),
    ).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(
      updateDoc(doc(alice, 'products', 'rules-inactive'), {
        active: true,
        updatedAt: serverTimestamp(),
      }),
    ).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(getDocsFromServer(collection(publicDb, 'products'))).rejects.toMatchObject({
      code: 'permission-denied',
    })
    await expect(
      getDocsFromServer(query(collection(publicDb, 'products'), where('active', '==', true))),
    ).resolves.toBeDefined()
  })

  it('seeds idempotently and paginates through the real catalog', async () => {
    const first = await seedCatalog(adminDb)
    expect(first.created + first.skipped).toBe(30)
    await expect(seedCatalog(adminDb)).resolves.toEqual({ created: 0, skipped: 30 })
    const snapshot = await getDocFromServer(doc(publicDb, 'products', seedProduct.id))
    expect(readProduct(snapshot.id, snapshot.data())).toMatchObject({
      id: seedProduct.id,
      createdAt: expect.any(Date),
    })
    const firstPage = await listProducts()
    await expect(
      getActiveProductsByIds([seedProduct.id, 'rules-inactive', 'missing-product']),
    ).resolves.toEqual([expect.objectContaining({ id: seedProduct.id })])
    expect(firstPage.products).toHaveLength(12)
    expect(firstPage.nextCursor).not.toBeNull()
    const secondPage = await listProducts(undefined, firstPage.nextCursor ?? undefined)
    expect(secondPage.products).toHaveLength(12)
    expect(
      new Set([...firstPage.products, ...secondPage.products].map((product) => product.id)).size,
    ).toBe(24)
    const prefix = await listProducts({ by: 'prefix', value: '  MÁFALDA ' })
    expect(prefix.products.map((product) => product.id)).toEqual(['seed-comic-mafalda'])
  })

  it('keeps normalized prefix bounds and tie-breaking across pages', async () => {
    const product = { ...seedProduct, name: 'QZ Audit' }
    const payload = {
      ...productDocument(product),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }
    await Promise.all(
      Array.from({ length: 13 }, async (_, index) => {
        const ref = doc(adminDb, 'products', 'prefix-audit-' + index)
        if (!(await getDocFromServer(ref)).exists()) await setDoc(ref, payload)
      }),
    )
    const page = await listProducts({ by: 'prefix', value: '  Q\u0179  ' })
    expect(page.products).toHaveLength(12)
    expect(page.nextCursor).not.toBeNull()
    const next = await listProducts({ by: 'prefix', value: 'qz' }, page.nextCursor ?? undefined)
    expect(next.products).toHaveLength(1)
    expect(next.nextCursor).toBeNull()
    expect(new Set([...page.products, ...next.products].map(({ id }) => id)).size).toBe(13)
  })

  it('blocks profile impersonation, escalation and sensitive field changes', async () => {
    const profile = {
      email: 'alice@example.com',
      displayName: 'Alice',
      photoURL: null,
      role: 'customer',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }
    const ref = doc(alice, 'users', 'rules-alice')
    await expect(setDoc(doc(bob, 'users', 'rules-alice'), profile)).rejects.toMatchObject({
      code: 'permission-denied',
    })
    await expect(setDoc(ref, { ...profile, role: 'admin' })).rejects.toMatchObject({
      code: 'permission-denied',
    })
    if (!(await getDocFromServer(ref)).exists()) await setDoc(ref, profile)
    await expect(getDocFromServer(doc(bob, 'users', 'rules-alice'))).rejects.toMatchObject({
      code: 'permission-denied',
    })
    await expect(
      updateDoc(ref, { email: 'other@example.com', updatedAt: serverTimestamp() }),
    ).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(
      updateDoc(ref, { displayName: 'Alicia', updatedAt: serverTimestamp() }),
    ).resolves.toBeUndefined()
  })

  it('checks cart ownership and validates every populated line', async () => {
    const item = {
      productId: seedProduct.id,
      name: seedProduct.name,
      category: seedProduct.category,
      image: {
        url: 'https://example.com/catalog.webp',
        alt: 'Imagen provisoria',
        storageKey: 'catalog/art.webp',
      },
      unitPriceInCents: 1,
      currency: 'ARS',
      quantity: 1,
      stock: 1,
    }
    const items = Array.from({ length: 4 }, (_, index) => ({ ...item, productId: `item-${index}` }))
    const cart = { userId: 'rules-alice', items, updatedAt: serverTimestamp() }
    const ref = doc(alice, 'carts', 'rules-alice')
    await setDoc(ref, cart)
    await expect(setDoc(ref, { ...cart, items: [...items, item] })).rejects.toMatchObject({
      code: 'permission-denied',
    })
    await expect(getDocFromServer(doc(bob, 'carts', 'rules-alice'))).rejects.toMatchObject({
      code: 'permission-denied',
    })
    await expect(setDoc(doc(bob, 'carts', 'rules-bob'), cart)).rejects.toMatchObject({
      code: 'permission-denied',
    })
    await expect(
      setDoc(ref, { ...cart, items: [...items.slice(0, 3), { ...item, quantity: 0 }] }),
    ).rejects.toMatchObject({ code: 'permission-denied' })
  })
  it('allows only the owner to read the migrated cart and prevents legacy overwrite or deletion', async () => {
    const admin = (await import('../../../server/firebase-admin')).checkoutAdmin
    vi.stubEnv('FIREBASE_CHECKOUT_USE_EMULATORS', 'true')
    const { db } = admin()
    const target = db.collection('carts').doc('rules-migrated')
    try {
      const owner = client('migrated-client', { sub: 'rules-migrated' })
      const ref = doc(owner, 'carts', 'rules-migrated')
      const items = Array.from({ length: 12 }, (_, index) =>
        createCartItem({ ...seedProduct, id: 'legacy-race-' + index }),
      )
      const v1 = {
        userId: 'rules-migrated',
        items: items.slice(0, 4),
        updatedAt: serverTimestamp(),
      }
      await setDoc(ref, v1)
      const staleBrowserItems = (await getDocFromServer(ref)).get('items')
      expect(staleBrowserItems).toHaveLength(4)
      await target.set({
        userId: 'rules-migrated',
        version: 2,
        items,
        writes: [],
        updatedAt: new Date(),
      })
      await expect(getDocFromServer(ref)).resolves.toMatchObject({ id: 'rules-migrated' })
      await expect(setDoc(ref, { ...v1, items: staleBrowserItems })).rejects.toMatchObject({
        code: 'permission-denied',
      })
      await expect(deleteDoc(ref)).rejects.toMatchObject({ code: 'permission-denied' })
      expect((await getDocFromServer(ref)).data()).toMatchObject({ version: 2, items })
      for (const other of [bob, adminDb, publicDb])
        await expect(getDocFromServer(doc(other, 'carts', 'rules-migrated'))).rejects.toMatchObject(
          { code: 'permission-denied' },
        )
      await expect(
        setDoc(doc(alice, 'carts', 'rules-alice'), {
          userId: 'rules-alice',
          version: 2,
          items: [],
          updatedAt: serverTimestamp(),
        }),
      ).rejects.toMatchObject({ code: 'permission-denied' })
    } finally {
      await target.delete()
      vi.unstubAllEnvs()
    }
  })

  it('isolates order reads and reserves writes for the privileged backend', async () => {
    // The emulator owner token is used only to arrange a test fixture, outside client rules.
    const backend = getFirestore(initializeApp({ projectId }, 'firestore-owner-fixture'))
    apps.push(backend.app)
    connectFirestoreEmulator(backend, '127.0.0.1', 8080, { mockUserToken: 'owner' })
    const data = { userId: 'rules-alice', status: 'pending', createdAt: Timestamp.now() }
    await setDoc(doc(backend, 'orders', 'rules-order'), data)
    await expect(getDocFromServer(doc(alice, 'orders', 'rules-order'))).resolves.toBeDefined()
    await expect(getDocFromServer(doc(bob, 'orders', 'rules-order'))).rejects.toMatchObject({
      code: 'permission-denied',
    })
    await expect(getDocFromServer(doc(adminDb, 'orders', 'rules-order'))).resolves.toBeDefined()
    await expect(setDoc(doc(alice, 'orders', 'rules-new-order'), data)).rejects.toMatchObject({
      code: 'permission-denied',
    })
    await expect(
      updateDoc(doc(adminDb, 'orders', 'rules-order'), { status: 'processing' }),
    ).rejects.toMatchObject({ code: 'permission-denied' })
    await deleteDoc(doc(backend, 'orders', 'rules-order'))
  })
})
