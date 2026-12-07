import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { Timestamp } from 'firebase-admin/firestore'
import type { Firestore } from 'firebase-admin/firestore'
import type { DecodedIdToken } from 'firebase-admin/auth'
import { createUserWithEmailAndPassword, signOut } from 'firebase/auth'
import { auth } from '../../config/firebase'
import { checkoutAdmin } from '../../../server/firebase-admin'
import { createOrder, findCheckout, transitionOrder } from '../../../server/orders'
import api from '../../../api/orders'
import cartApi from '../../../api/cart'
import { writeCart } from '../../../server/cart'
import { createSeedCatalog } from '../../data/catalog'
import { getOrder, listMyOrders } from '../../services/order.service'
import { createCartItem } from '../../utils/cart.utils'
import { normalizeSearchText } from '../../utils/search.utils'
import { checkoutFixture } from '../fixtures/checkout.fixture'
import { checkoutShipping } from '../../utils/checkout.utils'

beforeAll(() => vi.stubEnv('FIREBASE_CHECKOUT_USE_EMULATORS', 'true'))
const token = (uid: string, admin = false): DecodedIdToken => ({
  uid,
  sub: uid,
  email: uid + '@example.test',
  admin,
  auth_time: 1,
  aud: 'demo-comic-vault',
  iat: 1,
  exp: 2,
  iss: 'emulator',
  firebase: { identities: {}, sign_in_provider: 'password' },
})
const product = (id: string, stock: number, active = true) => ({
  ...createSeedCatalog()[0],
  id,
  name: id,
  nameNormalized: normalizeSearchText(id),
  stock,
  active,
  priceInCents: 1_500_000,
})
const fixtureProducts = new Set<string>()
afterAll(async () => {
  if (!fixtureProducts.size) return
  const { db } = checkoutAdmin()
  await Promise.all([...fixtureProducts].map((id) => db.collection('products').doc(id).delete()))
})

async function seed(uid: string, id: string, stock: number, active = true) {
  const { db } = checkoutAdmin()
  fixtureProducts.add(id)
  const { id: productId, createdAt, updatedAt, ...fields } = product(id, stock, active)
  await Promise.all([
    db
      .collection('products')
      .doc(productId)
      .set({
        ...fields,
        createdAt: Timestamp.fromDate(createdAt),
        updatedAt: Timestamp.fromDate(updatedAt),
      }),
    db.collection('users').doc(uid).set({ displayName: 'Demo' }),
  ])
  return db
}

async function legacyRevision(db: Firestore, uid: string, ids: string[]) {
  const updatedAt = Timestamp.now()
  await db
    .collection('carts')
    .doc(uid)
    .set({
      userId: uid,
      updatedAt,
      items: ids.map((id) => createCartItem(product(id, 10))),
    })
  return updatedAt.seconds + ':' + updatedAt.nanoseconds
}

describe('privileged transaction with the Firestore emulator', () => {
  it('migrates a legacy cart once, retains writes across retries, and detects concurrent revisions', async () => {
    const uid = 'cart-cas-' + crypto.randomUUID()
    const { db } = checkoutAdmin()
    const reference = db.collection('carts').doc(uid)
    const prior = Timestamp.now()
    const items = Array.from({ length: 12 }, (_, index) =>
      createCartItem(product('item-' + index, 5)),
    )
    await reference.set({ userId: uid, items: items.slice(0, 4), updatedAt: prior })
    const request = {
      id: crypto.randomUUID(),
      startedAt: Date.now(),
      revision: prior.seconds + ':' + prior.nanoseconds,
      items,
    }
    try {
      const concurrent = await Promise.allSettled([
        writeCart(db, uid, request),
        writeCart(db, uid, { ...request, id: crypto.randomUUID(), items: items.slice(0, 8) }),
      ])
      expect(concurrent.filter((outcome) => outcome.status === 'fulfilled')).toHaveLength(1)
      expect(concurrent.find((outcome) => outcome.status === 'rejected')).toMatchObject({
        reason: { code: 'cart-revision-changed' },
      })
      const snapshot = await reference.get()
      expect(snapshot.get('version')).toBe(2)
      const accepted = concurrent[0].status === 'fulfilled'
      const latest: unknown = snapshot.get('updatedAt')
      expect(latest).toBeInstanceOf(Timestamp)
      if (!(latest instanceof Timestamp)) throw new Error('Missing cart revision')
      const second = {
        ...request,
        id: crypto.randomUUID(),
        revision: latest.seconds + ':' + latest.nanoseconds,
      }
      expect(await writeCart(db, uid, second)).toEqual({ items })
      expect(await writeCart(db, uid, accepted ? request : second)).toEqual({ items })
      expect((await reference.get()).get('writes')).toHaveLength(2)
      await expect(writeCart(db, uid, { ...second, items: [] })).rejects.toMatchObject({
        code: 'cart-write-conflict',
      })
      await expect(
        writeCart(db, uid, {
          ...second,
          items: [...items, createCartItem(product('overflow', 5))],
        }),
      ).rejects.toMatchObject({ code: 'invalid-cart' })
      await expect(writeCart(db, uid, second, request.startedAt + 300_000)).rejects.toMatchObject({
        code: 'cart-write-expired',
      })
    } finally {
      await reference.delete()
    }
  }, 30000)
  it('creates once, preserves the historical snapshot and cleans the same cart revision only', async () => {
    const db = await seed('order-buyer', 'order-product', 4)
    const revision = Timestamp.now()
    const cart = db.collection('carts').doc('order-buyer')
    await cart.set({
      userId: 'order-buyer',
      updatedAt: revision,
      items: [createCartItem(product('order-product', 4), 2)],
    })
    const input = {
      ...checkoutFixture('order-product', 2),
      cartRevision: revision.seconds + ':' + revision.nanoseconds,
    }
    const actor = token('order-buyer')
    const created = await createOrder(db, actor, input)
    expect(created.cartCleaned).toBe(true)
    expect((await cart.get()).get('items')).toEqual([])
    await db.collection('products').doc('order-product').update({ priceInCents: 2_000_000 })
    expect(await createOrder(db, actor, input)).toEqual(created)
    expect((await db.collection('products').doc('order-product').get()).get('stock')).toBe(2)
    const stored = await db.collection('orders').doc(created.orderId).get()
    expect(stored.data()).toMatchObject({
      status: 'pending',
      subtotalInCents: 3_000_000,
      shippingInCents: 599_000,
      totalInCents: 3_599_000,
      items: [{ unitPriceInCents: 1_500_000 }],
    })
    await expect(
      createOrder(db, actor, { ...input, shipping: { ...input.shipping, method: 'express' } }),
    ).rejects.toMatchObject({ code: 'checkout-conflict' })
  })
  it('does not mutate stock for a failed mixed basket, inactive product or manipulated price', async () => {
    const db = await seed('order-mixed', 'order-available', 2)
    await seed('order-mixed', 'order-hidden', 2, false)
    const input = checkoutFixture('order-available')
    const actor = token('order-mixed')
    for (const other of ['order-missing', 'order-hidden']) {
      await expect(
        createOrder(db, actor, {
          ...input,
          cartRevision: await legacyRevision(db, actor.uid, ['order-available', other]),
          items: [...input.items, { productId: other, quantity: 1 }],
          review: { ...input.review, prices: { ...input.review.prices, [other]: 1_500_000 } },
        }),
      ).rejects.toMatchObject({ code: 'product-unavailable' })
    }
    await expect(
      createOrder(db, actor, {
        ...input,
        cartRevision: await legacyRevision(db, actor.uid, ['order-available']),
        review: { ...input.review, prices: { 'order-available': 1 } },
      }),
    ).rejects.toMatchObject({ code: 'price-changed' })
    expect((await db.collection('products').doc('order-available').get()).get('stock')).toBe(2)
    expect((await db.collection('orders').where('userId', '==', actor.uid).get()).size).toBe(0)
  })
  it('prevents overselling and restores inventory exactly once', async () => {
    const db = await seed('order-first', 'order-last-unit', 1)
    await db.collection('users').doc('order-second').set({ displayName: 'Demo' })
    const input = checkoutFixture('order-last-unit')
    const first = await legacyRevision(db, 'order-first', ['order-last-unit'])
    const second = await legacyRevision(db, 'order-second', ['order-last-unit'])
    const results = await Promise.allSettled([
      createOrder(db, token('order-first'), { ...input, cartRevision: first }),
      createOrder(db, token('order-second'), { ...input, cartRevision: second }),
    ])
    const winner = results.find((result) => result.status === 'fulfilled')
    const loser = results.find((result) => result.status === 'rejected')
    expect(winner?.status).toBe('fulfilled')
    expect(loser?.reason).toMatchObject({ code: 'insufficient-stock' })
    if (!winner) throw new Error('No successful order')
    const { orderId } = winner.value
    await expect(
      transitionOrder(db, token('customer'), orderId, 'cancelled'),
    ).rejects.toMatchObject({ code: 'admin-required' })
    const admin = token('operator', true)
    await expect(transitionOrder(db, admin, orderId, 'completed')).rejects.toMatchObject({
      code: 'invalid-transition',
    })
    await transitionOrder(db, admin, orderId, 'processing')
    await transitionOrder(db, admin, orderId, 'cancelled')
    await transitionOrder(db, admin, orderId, 'cancelled')
    expect((await db.collection('products').doc('order-last-unit').get()).get('stock')).toBe(1)
    await expect(transitionOrder(db, admin, orderId, 'processing')).rejects.toMatchObject({
      code: 'invalid-transition',
    })
  }, 30000)
  it('rejects a stale legacy checkout before touching stock and accepts the exact revision', async () => {
    const user = await createUserWithEmailAndPassword(
      auth,
      'order-' + crypto.randomUUID() + '@example.test',
      'demo-password',
    )
    try {
      const uid = user.user.uid
      const db = await seed(uid, 'order-real-token', 3)
      const previous = Timestamp.fromMillis(Date.now() - 1000)
      const latest = Timestamp.now()
      await db
        .collection('carts')
        .doc(uid)
        .set({
          userId: uid,
          updatedAt: latest,
          items: [createCartItem(product('order-real-token', 3), 2)],
        })
      const input = {
        ...checkoutFixture('order-real-token'),
        cartRevision: previous.seconds + ':' + previous.nanoseconds,
      }
      const bearer = await user.user.getIdToken()
      const send = (body: typeof input) =>
        api.fetch(
          new Request('http://localhost/api/orders', {
            method: 'POST',
            headers: {
              authorization: 'Bearer ' + bearer,
              'content-type': 'application/json',
            },
            body: JSON.stringify(body),
          }),
        )
      const stale = await send(input)
      expect(stale.status).toBe(409)
      expect(await stale.json()).toEqual({ code: 'cart-changed' })
      expect((await db.collection('products').doc('order-real-token').get()).get('stock')).toBe(3)
      expect((await db.collection('carts').doc(uid).get()).get('items')).toHaveLength(1)
      const confirmed = checkoutFixture('order-real-token', 2)
      const response = await send({
        ...confirmed,
        cartRevision: latest.seconds + ':' + latest.nanoseconds,
      })
      expect(response.status).toBe(200)
      const result = await response.json()
      expect(result.cartCleaned).toBe(true)
      expect((await db.collection('carts').doc(uid).get()).get('items')).toHaveLength(0)
      expect((await getOrder(result.orderId))?.userId).toBe(uid)
      expect((await listMyOrders()).map(({ id }) => id)).toContain(result.orderId)
    } finally {
      await signOut(auth)
    }
  })
  it('recovers a committed checkout by verified UID and refuses a second order for the consumed cart', async () => {
    const user = await createUserWithEmailAndPassword(
      auth,
      'recovery-' + crypto.randomUUID() + '@example.test',
      'demo-password',
    )
    const uid = user.user.uid
    const productIds = Array.from({ length: 12 }, (_, index) => 'recovery-product-' + index)
    const [db] = await Promise.all(productIds.map((productId) => seed(uid, productId, 3)))
    const items = productIds.map((productId) => createCartItem(product(productId, 3)))
    const idToken = await user.user.getIdToken()
    const headers = { authorization: 'Bearer ' + idToken, 'content-type': 'application/json' }
    const cart = db.collection('carts').doc(uid)
    try {
      const request = {
        id: crypto.randomUUID(),
        startedAt: Date.now(),
        revision: null,
        items,
      }
      const patch = (payload: unknown, authorization = headers) =>
        cartApi.fetch(
          new Request('http://localhost/api/cart', {
            method: 'PATCH',
            headers: authorization,
            body: JSON.stringify(payload),
          }),
        )
      expect((await patch(request, { ...headers, authorization: '' })).status).toBe(401)
      expect((await patch({ ...request, userId: 'other' })).status).toBe(400)
      expect((await patch('x'.repeat(65 * 1024))).status).toBe(413)
      expect((await patch({ ...request, items: [{ ...items[0], quantity: 100 }] })).status).toBe(
        400,
      )
      expect((await patch(request)).status).toBe(200)
      const stored: unknown = (await cart.get()).get('updatedAt')
      if (!(stored instanceof Timestamp)) throw new Error('Missing cart revision')
      const input = {
        ...checkoutFixture(productIds[0]),
        items: productIds.map((productId) => ({ productId, quantity: 1 })),
        review: {
          prices: Object.fromEntries(productIds.map((productId) => [productId, 1_500_000])),
          shippingInCents: checkoutShipping(productIds.length * 1_500_000, 'standard'),
        },
        cartRevision: stored.seconds + ':' + stored.nanoseconds,
        requireCurrentCart: true as const,
      }
      const lookup = (id: string, authorization = headers) =>
        api.fetch(
          new Request('http://localhost/api/orders?checkoutId=' + id, { headers: authorization }),
        )
      expect((await lookup(input.checkoutId)).status).toBe(404)
      expect(
        (await lookup(input.checkoutId, { ...headers, authorization: 'Bearer a.b.c' })).status,
      ).toBe(401)
      const create = (body: typeof input) =>
        api.fetch(
          new Request('http://localhost/api/orders', {
            method: 'POST',
            headers,
            body: JSON.stringify(body),
          }),
        )
      const [first, second] = await Promise.all([create(input), create(input)])
      expect([first.status, second.status]).toEqual([200, 200])
      const recovered = await lookup(input.checkoutId)
      expect(recovered.headers.get('cache-control')).toBe('no-store')
      expect(await recovered.json()).toEqual({ ...(await second.json()), status: 'pending' })
      const duplicate = await create({ ...input, checkoutId: crypto.randomUUID() })
      expect(await duplicate.json()).toEqual({ code: 'cart-changed' })
      const receipt = await findCheckout(db, uid, input.checkoutId)
      expect(receipt).toMatchObject({ status: 'pending', cartCleaned: true })
      expect(await findCheckout(db, 'other-checkout-owner', input.checkoutId)).toBeNull()
      expect(
        (await create({ ...input, shipping: { ...input.shipping, method: 'express' } })).status,
      ).toBe(409)
      expect(
        (await db.getAll(...productIds.map((id) => db.collection('products').doc(id)))).every(
          (entry) => entry.get('stock') === 2,
        ),
      ).toBe(true)
      expect((await cart.get()).get('items')).toEqual([])
      expect((await db.collection('orders').where('userId', '==', uid).get()).size).toBe(1)
      if (!receipt) throw new Error('Missing recovered order')
      const operator = token('recovery-admin', true)
      await transitionOrder(db, operator, receipt.orderId, 'cancelled')
      await transitionOrder(db, operator, receipt.orderId, 'cancelled')
      expect(await (await lookup(input.checkoutId)).json()).toMatchObject({ status: 'cancelled' })
      expect(
        (await db.getAll(...productIds.map((id) => db.collection('products').doc(id)))).every(
          (entry) => entry.get('stock') === 3,
        ),
      ).toBe(true)
    } finally {
      await cart.delete()
      await signOut(auth)
    }
  }, 30000)
})
