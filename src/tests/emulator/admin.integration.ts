import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { Timestamp } from 'firebase-admin/firestore'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import { beginUpload, finishUpload } from '../../../server/catalog-uploads'
import { checkoutAdmin } from '../../../server/firebase-admin'
import orderStatus from '../../../api/admin/order-status'
import presign from '../../../api/admin/uploads/presign'
import finalize from '../../../api/admin/uploads/finalize'
import products from '../../../api/admin/products'
import { demoCatalog, demoMedia } from '../../../server/demo-catalog'
import { createOrder } from '../../../server/orders'
import { auth } from '../../config/firebase'
import { PRODUCT_CATEGORIES } from '../../constants/categories'
import { createSeedCatalog } from '../../data/catalog'
import { productDocument } from '../../data/documents'
import { listCatalog, getCatalogEntry, listOrders, loadAnalytics } from '../../services/admin-data'
import { createProduct } from '../../services/product.service'
import type { Product } from '../../types'
import { normalizeSearchText } from '../../utils/search.utils'
import type { ProductRevision } from '../../services/admin-data'
import { checkoutFixture } from '../fixtures/checkout.fixture'
import { createCartItem } from '../../utils/cart.utils'
import { record } from '../../utils/checkout-validation'

const uid = 'admin-integration-' + crypto.randomUUID()
const password = 'admin-local-password'
const email = uid + '@example.test'
const fixtureIds = new Set<string>()
let token: string
const request = (url: string, method: string, data: unknown, credentials = token) =>
  new Request('http://localhost' + url, {
    method,
    headers: { authorization: 'Bearer ' + credentials, 'content-type': 'application/json' },
    body: JSON.stringify(data),
  })
const save = (product: Product, revision: ProductRevision | null = null) => {
  const fields = Object.fromEntries(
    Object.entries(productDocument(product)).filter(
      ([key]) => key !== 'createdAt' && key !== 'updatedAt',
    ),
  )
  return products.fetch(
    request('/api/admin/products', 'POST', { id: product.id, fields, revision }),
  )
}
beforeAll(async () => {
  vi.stubEnv('FIREBASE_CHECKOUT_USE_EMULATORS', 'true')
  const admin = checkoutAdmin()
  await admin.auth.createUser({ uid, email, password })
  await admin.auth.setCustomUserClaims(uid, { admin: true })
  const session = await signInWithEmailAndPassword(auth, email, password)
  token = await session.user.getIdToken(true)
})
afterAll(async () => {
  await signOut(auth)
  if (!fixtureIds.size) return
  const { db } = checkoutAdmin()
  await Promise.all([...fixtureIds].map((id) => db.collection('products').doc(id).delete()))
})
const fixture = (suffix: string) => {
  const id = 'admin-fixture-' + suffix
  fixtureIds.add(id)
  const name = 'Fixture admin ' + suffix
  return { ...createSeedCatalog()[0], id, name, nameNormalized: name.toLowerCase(), stock: 5 }
}
describe('admin claims, catalog, order endpoint and verified images', () => {
  it('combines every catalog category, visibility and name prefix on server queries', async () => {
    const categories = Object.values(PRODUCT_CATEGORIES)
    const seed = createSeedCatalog()
    const samples = categories.flatMap((category) => {
      const draft = seed.find((item) => item.category === category)
      if (!draft) throw new Error('Missing catalog fixture')
      return [true, false].map((active) => {
        const id = 'admin-filter-' + category + '-' + active
        const name = '000 Álbum de prueba ' + category
        fixtureIds.add(id)
        return { ...draft, id, name, nameNormalized: normalizeSearchText(name), active }
      })
    })
    await Promise.all(samples.map(createProduct))
    for (const category of [undefined, ...categories]) {
      await Promise.all(
        [undefined, true, false].flatMap((active) =>
          ['', '  000 ALBÚM'].map(async (search) => {
            const { items } = await listCatalog({ category, active, search })
            const matches = samples
              .filter((item) => !category || item.category === category)
              .filter((item) => active === undefined || item.active === active)
            expect(
              items
                .filter((item) => samples.some(({ id }) => id === item.id))
                .map(({ id }) => id)
                .sort(),
            ).toEqual(matches.map(({ id }) => id).sort())
            expect(
              items.every(
                (item) =>
                  (!category || item.category === category) &&
                  (active === undefined || item.active === active),
              ),
            ).toBe(true)
          }),
        ),
      )
    }
    expect(
      await listCatalog({ category: 'comics', active: true, search: '999 sin coincidencias' }),
    ).toEqual({
      items: [],
      next: undefined,
    })
  })
  it('creates, filters, paginates and detects stale stock without overwriting it', async () => {
    const { db } = checkoutAdmin()
    const first = fixture('01')
    expect((await save(first)).status).toBe(200)
    await Promise.all(
      Array.from({ length: 12 }, (_, i) => createProduct(fixture(String(i + 2).padStart(2, '0')))),
    )
    const result = await listCatalog({ search: 'Fixture admin', category: 'comics', active: true })
    expect(result.items).toHaveLength(12)
    expect(result.next).toBeDefined()
    const next = await listCatalog(
      { search: 'Fixture admin', category: 'comics', active: true },
      result.next,
    )
    expect(next.items).toHaveLength(1)
    expect(next.next).toBeUndefined()
    expect(new Set([...result.items, ...next.items].map((item) => item.id)).size).toBe(13)
    await expect(
      listCatalog({ search: 'Fixture admin', category: 'comics', active: false }, result.next),
    ).rejects.toMatchObject({ code: 'invalid-cursor' })
    const loaded = await getCatalogEntry(first.id)
    if (!loaded) throw new Error('Expected product')
    await db.collection('products').doc(first.id).update({ stock: 4 })
    expect((await save({ ...loaded.product, active: false }, loaded.revision)).status).toBe(409)
    const latest = await getCatalogEntry(first.id)
    if (!latest) throw new Error('Expected latest product')
    expect((await save({ ...latest.product, active: false }, latest.revision)).status).toBe(200)
    expect(
      (await listCatalog({ search: 'Fixture admin', active: false })).items.map((item) => item.id),
    ).toContain(first.id)
    const inactive = await getCatalogEntry(first.id)
    if (!inactive) throw new Error('Expected inactive product')
    expect((await save({ ...inactive.product, active: true }, inactive.revision)).status).toBe(200)
    expect((await getCatalogEntry(first.id))?.product).toMatchObject({ stock: 4, active: true })
    expect((await loadAnalytics()).active).toBeGreaterThanOrEqual(13)
  })
  it('cancels through the endpoint, records the operator and restores inventory once', async () => {
    const { db, auth: adminAuth } = checkoutAdmin()
    const buyer = await adminAuth.createUser({
      email: 'buyer-' + crypto.randomUUID() + '@example.test',
      password,
    })
    await db.collection('users').doc(buyer.uid).set({ displayName: 'Comprador local' })
    const draft = { ...fixture('order'), priceInCents: 1_500_000 }
    const shaped = productDocument(draft)
    await db
      .collection('products')
      .doc(draft.id)
      .set({ ...shaped, createdAt: Timestamp.now(), updatedAt: Timestamp.now() })
    const signed = await adminAuth.verifyIdToken(await auth.currentUser!.getIdToken())
    const revision = Timestamp.now()
    await db
      .collection('carts')
      .doc(buyer.uid)
      .set({
        userId: buyer.uid,
        items: [createCartItem(draft)],
        updatedAt: revision,
      })
    const order = await createOrder(
      db,
      { ...signed, uid: buyer.uid, email: buyer.email },
      { ...checkoutFixture(draft.id), cartRevision: revision.seconds + ':' + revision.nanoseconds },
    )
    const patch = () =>
      orderStatus.fetch(
        request('/api/admin/order-status', 'PATCH', {
          orderId: order.orderId,
          status: 'cancelled',
        }),
      )
    expect((await patch()).status).toBe(200)
    expect((await patch()).status).toBe(200)
    const snapshot = await db.collection('orders').doc(order.orderId).get()
    expect(snapshot.get('statusHistory')).toHaveLength(2)
    expect(snapshot.get('statusHistory')[1]).toMatchObject({
      changedBy: uid,
      previousStatus: 'pending',
      status: 'cancelled',
    })
    expect((await db.collection('products').doc(draft.id).get()).get('stock')).toBe(5)
    expect(
      (
        await orderStatus.fetch(
          request('/api/admin/order-status', 'PATCH', {
            orderId: order.orderId,
            status: 'processing',
          }),
        )
      ).status,
    ).toBe(409)
    expect((await listOrders('cancelled')).items.some((item) => item.id === order.orderId)).toBe(
      true,
    )
  })
  it('publishes only its own inspected media and refuses fabricated storage references', async () => {
    const item = fixture('media-valid')
    const file = Uint8Array.from(
      await sharp({ create: { width: 2, height: 2, channels: 3, background: '#d4af37' } })
        .png()
        .toBuffer(),
    )
    const metadata = {
      mime: 'image/png',
      size: file.byteLength,
      checksum: createHash('sha256').update(file).digest('base64'),
      productId: item.id,
    }
    const response = await presign.fetch(request('/api/admin/uploads/presign', 'POST', metadata))
    expect(response.status).toBe(200)
    const signature = await response.json()
    const finish = () =>
      finalize.fetch(request('/api/admin/uploads/finalize', 'POST', { id: signature.id }))
    expect((await finish()).status).toBe(404)
    expect(
      (
        await demoMedia(
          new Request('http://localhost' + signature.url, {
            method: 'PUT',
            headers: { 'content-type': 'image/png' },
            body: file,
          }),
        )
      ).status,
    ).toBe(204)
    const { db } = checkoutAdmin()
    await expect(
      finishUpload(db, demoCatalog, 'other-administrator', { id: signature.id }),
    ).rejects.toMatchObject({ code: 'upload-not-found' })
    await expect(
      finishUpload(db, demoCatalog, uid, { id: signature.id }, { productId: 'other-product' }),
    ).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(
      beginUpload(db, demoCatalog, uid, metadata, { productId: 'other-product' }),
    ).rejects.toMatchObject({ code: 'permission-denied' })
    const publishUnverified = vi.fn()
    await expect(
      finishUpload(
        db,
        {
          ...demoCatalog,
          readStaged: async () => new Uint8Array(file.byteLength),
          publish: publishUnverified,
        },
        uid,
        { id: signature.id },
      ),
    ).rejects.toMatchObject({ code: 'image-metadata-mismatch' })
    expect(publishUnverified).not.toHaveBeenCalled()
    await expect(
      finishUpload(
        db,
        {
          ...demoCatalog,
          publish: async (...args) => {
            await demoCatalog.publish(...args)
            throw new Error('Simulated interruption after publication')
          },
        },
        uid,
        { id: signature.id },
      ),
    ).rejects.toThrow('Simulated interruption')
    expect((await db.collection('catalogMedia').doc(signature.id).get()).get('url')).toBeUndefined()
    const [finalized, concurrent] = await Promise.all([finish(), finish()])
    expect([finalized.status, concurrent.status]).toEqual([200, 200])
    const media = await finalized.json()
    expect(await concurrent.json()).toEqual(media)
    expect(await (await finish()).json()).toEqual(media)
    const fake = fixture('media-denied')
    const claimed = {
      url: media.url,
      storageKey: 'published/' + crypto.randomUUID() + '-' + '0'.repeat(64) + '.webp',
      alt: 'No verificada',
    }
    await expect(createProduct({ ...fake, images: [claimed] })).rejects.toMatchObject({
      code: 'permission-denied',
    })
    expect((await save({ ...fake, images: [claimed] })).status).toBe(422)
    expect(
      (await save({ ...fake, images: [{ ...media, alt: 'Producto incorrecto' }] })).status,
    ).toBe(422)
    expect(
      (
        await save({
          ...item,
          images: [0, 1, 2, 3].map((i) => ({ ...media, alt: 'Imagen validada ' + i })),
        })
      ).status,
    ).toBe(200)
    expect((await getCatalogEntry(item.id))?.product.images).toHaveLength(4)
  })
  it('rejects expired intents and bounds presigning per administrator', async () => {
    const { db } = checkoutAdmin()
    const operator = 'quota-' + crypto.randomUUID()
    const metadata = {
      mime: 'image/png',
      size: 3,
      checksum: createHash('sha256').update('abc').digest('base64'),
      productId: 'quota-fixture',
    }
    const { beginUpload } = await import('../../../server/catalog-uploads')
    const slots = await Promise.all(
      Array.from({ length: 12 }, () => beginUpload(db, demoCatalog, operator, metadata)),
    )
    await expect(beginUpload(db, demoCatalog, operator, metadata)).rejects.toMatchObject({
      code: 'upload-rate-limit',
    })
    await db
      .collection('catalogMedia')
      .doc(slots[0].id)
      .update({ expiresAt: Date.now() - 600000 })
    await expect(
      finishUpload(db, demoCatalog, operator, { id: slots[0].id }),
    ).rejects.toMatchObject({
      code: 'upload-expired',
    })
  }, 30000)
  it('rejects a live customer token and a disabled administrator before touching upload state', async () => {
    const { auth: admin } = checkoutAdmin()
    const identity = await admin.createUser({
      email: 'revoked-media-' + crypto.randomUUID() + '@example.test',
      password,
    })
    try {
      const signIn = async () => {
        const response = await fetch(
          'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-api-key',
          {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ email: identity.email, password, returnSecureToken: true }),
          },
        )
        const session: unknown = await response.json()
        if (!record(session) || typeof session.idToken !== 'string')
          throw new Error('No emulator token')
        return session.idToken
      }
      const customerToken = await signIn()
      const mediaIntent = { id: crypto.randomUUID() }
      expect(
        (
          await finalize.fetch(
            request('/api/admin/uploads/finalize', 'POST', mediaIntent, customerToken),
          )
        ).status,
      ).toBe(403)
      await admin.setCustomUserClaims(identity.uid, { admin: true })
      const adminToken = await signIn()
      expect(
        (
          await finalize.fetch(
            request('/api/admin/uploads/finalize', 'POST', mediaIntent, adminToken),
          )
        ).status,
      ).toBe(404)
      await admin.updateUser(identity.uid, { disabled: true })
      const denied = await finalize.fetch(
        request('/api/admin/uploads/finalize', 'POST', mediaIntent, adminToken),
      )
      expect(denied.status).toBe(401)
      expect(await denied.json()).toEqual({ code: 'unauthenticated' })
    } finally {
      await admin.deleteUser(identity.uid)
    }
  })
})
