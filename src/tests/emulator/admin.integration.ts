import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { Timestamp } from 'firebase-admin/firestore'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import { finishUpload } from '../../../server/catalog-uploads'
import { checkoutAdmin } from '../../../server/firebase-admin'
import orderStatus from '../../../api/admin/order-status'
import presign from '../../../api/admin/uploads/presign'
import finalize from '../../../api/admin/uploads/finalize'
import products from '../../../api/admin/products'
import { demoCatalog, demoMedia } from '../../../server/demo-catalog'
import { createOrder } from '../../../server/orders'
import { auth } from '../../config/firebase'
import { createSeedCatalog } from '../../data/catalog'
import { productDocument } from '../../data/documents'
import { listCatalog, getCatalogEntry, listOrders, loadAnalytics } from '../../services/admin-data'
import { createProduct } from '../../services/product.service'
import type { Product } from '../../types'
import type { ProductRevision } from '../../services/admin-data'
import { checkoutFixture } from '../fixtures/checkout.fixture'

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
    const order = await createOrder(
      db,
      { ...signed, uid: buyer.uid, email: buyer.email },
      checkoutFixture(draft.id),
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
    const payload = new FormData()
    payload.set('file', new Blob([file], { type: 'image/png' }), 'fixture.png')
    expect(
      (
        await demoMedia(
          new Request('http://localhost' + signature.url, { method: 'POST', body: payload }),
        )
      ).status,
    ).toBe(204)
    const { db } = checkoutAdmin()
    await expect(
      finishUpload(db, demoCatalog, 'other-administrator', { id: signature.id }),
    ).rejects.toMatchObject({ code: 'upload-not-found' })
    await expect(
      finishUpload(
        db,
        {
          ...demoCatalog,
          publish: async (...args) => {
            await demoCatalog.publish(...args)
            throw new Error('Simulated interruption after copy')
          },
        },
        uid,
        { id: signature.id },
      ),
    ).rejects.toThrow('Simulated interruption')
    expect((await db.collection('catalogMedia').doc(signature.id).get()).get('url')).toBeUndefined()
    const finalized = await finish()
    expect(finalized.status).toBe(200)
    const media = await finalized.json()
    expect(await (await finish()).json()).toEqual(media)
    const fake = fixture('media-denied')
    const claimed = {
      url: media.url,
      storageKey: 'catalog/managed/' + crypto.randomUUID(),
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
})
