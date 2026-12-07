import { createHash } from 'node:crypto'
import { Timestamp } from 'firebase-admin/firestore'
import type { Firestore } from 'firebase-admin/firestore'
import type { DecodedIdToken } from 'firebase-admin/auth'
import { checkoutShipping } from '../src/utils/checkout.utils.js'
import { calculateLineSubtotal, sumMoneyAmounts } from '../src/utils/money.utils.js'
import { canTransitionOrderStatus } from '../src/utils/order.utils.js'
import { record, documentId } from '../src/utils/checkout-validation.js'
import type { CheckoutRequest, CheckoutReceipt } from '../src/utils/checkout-validation.js'
import type { Order, OrderItem, OrderStatus } from '../src/types/index.js'
import { ORDER_STATUSES } from '../src/constants/orders.js'
import { CART_DOCUMENT_VERSION, MAX_CART_LINES, MAX_CART_QUANTITY } from '../src/constants/cart.js'
import { OrderError } from './order-errors.js'
import { readProductFields, validateCartItems, email, text } from '../src/data/documents.js'

const digest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex')
export const checkoutOrderId = (uid: string, checkoutId: string) => digest([uid, checkoutId])

export async function findCheckout(db: Firestore, uid: string, checkoutId: string) {
  if (!documentId(uid)) throw new OrderError(403, 'permission-denied')
  const orderId = checkoutOrderId(uid, checkoutId)
  const order = await db.collection('orders').doc(orderId).get()
  if (!order.exists || order.get('userId') !== uid) return null
  const status = Object.values(ORDER_STATUSES).find((value) => value === order.get('status'))
  if (!status) throw new OrderError(409, 'invalid-order')
  return { orderId, status, cartCleaned: order.get('cartCleaned') === true }
}

export async function createOrder(
  db: Firestore,
  actor: DecodedIdToken,
  input: CheckoutRequest,
): Promise<CheckoutReceipt> {
  if (!documentId(actor.uid) || !email(actor.email)) throw new OrderError(403, 'profile-required')
  const buyerEmail = actor.email
  const orderId = checkoutOrderId(actor.uid, input.checkoutId)
  const { cartRevision, requireCurrentCart, ...confirmed } = input
  const fingerprint = digest(confirmed)
  const order = db.collection('orders').doc(orderId)
  const cart = db.collection('carts').doc(actor.uid)
  const products = input.items.map(({ productId }) => db.collection('products').doc(productId))
  const profile = db.collection('users').doc(actor.uid)

  return db.runTransaction(async (transaction) => {
    const prior = await transaction.get(order)
    if (prior.exists) {
      if (prior.get('userId') !== actor.uid || prior.get('requestFingerprint') !== fingerprint)
        throw new OrderError(409, 'checkout-conflict')
      return { orderId, cartCleaned: prior.get('cartCleaned') === true }
    }
    const [profileSnapshot, cartSnapshot, ...inventory] = await transaction.getAll(
      profile,
      cart,
      ...products,
    )
    const displayName: unknown = profileSnapshot.get('displayName')
    if (!text(displayName)) throw new OrderError(403, 'profile-required')
    const updatedAt: unknown = cartSnapshot.get('updatedAt')
    const original: unknown = cartSnapshot.get('items')
    const sameRevision =
      cartSnapshot.get('userId') === actor.uid &&
      updatedAt instanceof Timestamp &&
      cartRevision === updatedAt.seconds + ':' + updatedAt.nanoseconds
    if (
      (requireCurrentCart || cartSnapshot.get('version') === CART_DOCUMENT_VERSION) &&
      (!sameRevision ||
        !validateCartItems(original) ||
        original.length !== input.items.length ||
        input.items.some(
          (line) =>
            !original.some(
              (item) => item.productId === line.productId && item.quantity === line.quantity,
            ),
        ))
    )
      throw new OrderError(409, 'cart-changed')
    const lines: OrderItem[] = inventory.map((snapshot, index) => {
      const { quantity, productId } = input.items[index]
      if (!snapshot.exists) throw new OrderError(409, 'product-unavailable', { productId })
      const product = readProductFields(snapshot.data())
      if (!product.active) throw new OrderError(409, 'product-unavailable', { productId })
      if (product.stock < quantity)
        throw new OrderError(409, 'insufficient-stock', { productId, available: product.stock })
      return {
        productId,
        name: product.name,
        category: product.category,
        image: product.images[0] ?? null,
        unitPriceInCents: product.priceInCents,
        currency: 'ARS',
        quantity,
        subtotalInCents: calculateLineSubtotal(product.priceInCents, quantity),
      }
    })
    const subtotalInCents = sumMoneyAmounts(lines.map(({ subtotalInCents }) => subtotalInCents))
    const shippingInCents = checkoutShipping(subtotalInCents, input.shipping.method)
    const totalInCents = sumMoneyAmounts([subtotalInCents, shippingInCents])
    if (
      shippingInCents !== input.review.shippingInCents ||
      lines.some((item) => input.review.prices[item.productId] !== item.unitPriceInCents)
    ) {
      throw new OrderError(409, 'price-changed', {
        prices: Object.fromEntries(lines.map((item) => [item.productId, item.unitPriceInCents])),
        shippingInCents,
      })
    }
    const now = Timestamp.now()
    const cartCleaned =
      sameRevision &&
      validateCartItems(original) &&
      lines.every((line) =>
        original.some(
          (item) => item.productId === line.productId && item.quantity >= line.quantity,
        ),
      )
    const document: Omit<Order, 'id' | 'createdAt' | 'updatedAt' | 'statusHistory'> = {
      checkoutId: input.checkoutId,
      userId: actor.uid,
      customer: { userId: actor.uid, displayName, email: buyerEmail },
      status: 'pending',
      shipping: input.shipping,
      payment: input.payment,
      items: lines,
      currency: 'ARS',
      subtotalInCents,
      shippingInCents,
      totalInCents,
    }
    transaction.create(order, {
      ...document,
      requestFingerprint: fingerprint,
      cartCleaned,
      createdAt: now,
      updatedAt: now,
      statusHistory: [{ status: 'pending', changedAt: now, changedBy: actor.uid }],
    })
    inventory.forEach((snapshot, index) => {
      const stock: unknown = snapshot.get('stock')
      if (typeof stock !== 'number') throw new OrderError(409, 'product-unavailable')
      transaction.update(snapshot.ref, { stock: stock - lines[index].quantity, updatedAt: now })
    })
    if (cartCleaned) {
      const bought = new Map(lines.map((line) => [line.productId, line.quantity]))
      const items = original.flatMap((item) => {
        const quantity = item.quantity - (bought.get(item.productId) ?? 0)
        return quantity > 0 ? [{ ...item, quantity }] : []
      })
      transaction.update(cart, { items, updatedAt: now })
    }
    return { orderId, cartCleaned }
  })
}

export async function transitionOrder(
  db: Firestore,
  actor: DecodedIdToken,
  id: string,
  status: OrderStatus,
) {
  if (actor.admin !== true) throw new OrderError(403, 'admin-required')
  if (!documentId(id) || !Object.values(ORDER_STATUSES).includes(status))
    throw new OrderError(400, 'invalid-request')
  const reference = db.collection('orders').doc(id)
  return db.runTransaction(async (transaction) => {
    const order = await transaction.get(reference)
    if (!order.exists) throw new OrderError(404, 'order-not-found')
    const previous = Object.values(ORDER_STATUSES).find((value) => value === order.get('status'))
    if (previous === status && status === 'cancelled') return
    if (!previous || !canTransitionOrderStatus(previous, status))
      throw new OrderError(409, 'invalid-transition')
    const history: unknown = order.get('statusHistory')
    if (!Array.isArray(history) || !history.length || history.length >= 3)
      throw new OrderError(409, 'invalid-order')
    const now = Timestamp.now()
    if (status === 'cancelled') {
      const lines: unknown = order.get('items')
      if (!Array.isArray(lines) || !lines.length || lines.length > MAX_CART_LINES)
        throw new OrderError(409, 'invalid-order')
      const units = new Map<string, number>()
      for (const line of lines as unknown[]) {
        if (
          !record(line) ||
          !documentId(line.productId) ||
          typeof line.quantity !== 'number' ||
          !Number.isSafeInteger(line.quantity) ||
          line.quantity < 1 ||
          line.quantity > MAX_CART_QUANTITY ||
          units.has(line.productId)
        )
          throw new OrderError(409, 'invalid-order')
        units.set(line.productId, line.quantity)
      }
      const products = await transaction.getAll(
        ...[...units.keys()].map((key) => db.collection('products').doc(key)),
      )
      for (const product of products) {
        if (!product.exists) throw new OrderError(409, 'inventory-unavailable')
        const { stock } = readProductFields(product.data())
        const restored = stock + (units.get(product.id) ?? 0)
        if (restored > 1_000_000) throw new OrderError(409, 'inventory-unavailable')
        transaction.update(product.ref, { stock: restored, updatedAt: now })
      }
    }
    transaction.update(reference, {
      status,
      updatedAt: now,
      statusHistory: [
        ...history,
        { previousStatus: previous, status, changedAt: now, changedBy: actor.uid },
      ],
    })
  })
}
