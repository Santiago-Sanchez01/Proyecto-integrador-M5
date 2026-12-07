import { ARGENTINA_PROVINCES, PAYMENT_METHODS, SHIPPING_METHODS } from '../constants/checkout.js'
import { MAX_CART_LINES, MAX_CART_QUANTITY } from '../constants/cart.js'
import type { CreateOrderInput, ShippingDetails } from '../types/index.js'
import { isValidMoneyAmount } from './validation.utils.js'

export interface CheckoutReview {
  prices: Record<string, number>
  shippingInCents: number
}
export interface CheckoutRequest extends CreateOrderInput {
  review: CheckoutReview
  cartRevision: string | null
  requireCurrentCart?: true
}
export interface CheckoutReceipt {
  orderId: string
  cartCleaned: boolean
}

export const requestId = (value: unknown): value is string =>
  typeof value === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)

export const cartRevision = (value: unknown): value is string | null =>
  value === null || (typeof value === 'string' && /^-?\d{1,12}:\d{1,9}$/.test(value))

export function record(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype
  )
}

export function documentId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.length <= 256 &&
    !value.includes('/') &&
    value !== '.' &&
    value !== '..' &&
    !/^__.*__$/.test(value)
  )
}

const keys = (value: Record<string, unknown>, allowed: string[]) =>
  Object.keys(value).every((key) => allowed.includes(key))
const field = (value: unknown, max: number) =>
  typeof value === 'string' &&
  value.trim().length > 0 &&
  value.trim().length <= max &&
  [...value].every((character) => character.charCodeAt(0) >= 32)
    ? value.trim()
    : null

export function parseShipping(value: unknown): ShippingDetails | null {
  if (!record(value) || !keys(value, ['address', 'method']) || !record(value.address)) return null
  const methods = Object.values(SHIPPING_METHODS)
  const method = methods.find((entry) => entry === value.method)
  const a = value.address
  if (
    !method ||
    !keys(a, [
      'country',
      'recipientName',
      'phone',
      'street',
      'streetNumber',
      'apartment',
      'city',
      'province',
      'postalCode',
      'additionalInfo',
    ])
  )
    return null
  const recipientName = field(a.recipientName, 120)
  const phone = field(a.phone, 35)
  const street = field(a.street, 140)
  const streetNumber = field(a.streetNumber, 30)
  const city = field(a.city, 100)
  const postalCode = field(a.postalCode, 12)
  const province = ARGENTINA_PROVINCES.find((entry) => entry === a.province)
  const apartment = field(a.apartment, 50)
  const additionalInfo = field(a.additionalInfo, 350)
  if (
    a.country !== 'AR' ||
    !recipientName ||
    !phone ||
    !street ||
    !streetNumber ||
    !city ||
    !province ||
    !postalCode ||
    !/^[+0-9() .-]+$/.test(phone) ||
    phone.replace(/\D/g, '').length < 6 ||
    !/^[a-z0-9 -]+$/i.test(postalCode) ||
    (a.apartment !== undefined && !apartment) ||
    (a.additionalInfo !== undefined && !additionalInfo)
  )
    return null
  return {
    method,
    address: {
      country: 'AR',
      recipientName,
      phone,
      street,
      streetNumber,
      city,
      province,
      postalCode,
      ...(apartment ? { apartment } : {}),
      ...(additionalInfo ? { additionalInfo } : {}),
    },
  }
}

export function parseCheckoutRequest(value: unknown): CheckoutRequest | null {
  if (
    !record(value) ||
    !keys(value, [
      'checkoutId',
      'items',
      'shipping',
      'payment',
      'review',
      'cartRevision',
      'requireCurrentCart',
    ]) ||
    !requestId(value.checkoutId) ||
    !Array.isArray(value.items) ||
    value.items.length < 1 ||
    value.items.length > MAX_CART_LINES ||
    !record(value.payment) ||
    !keys(value.payment, ['method', 'simulated']) ||
    value.payment.simulated !== true ||
    !record(value.review) ||
    !keys(value.review, ['prices', 'shippingInCents']) ||
    !record(value.review.prices) ||
    !isValidMoneyAmount(value.review.shippingInCents) ||
    !cartRevision(value.cartRevision) ||
    (value.requireCurrentCart !== undefined &&
      (value.requireCurrentCart !== true || value.cartRevision === null))
  )
    return null
  const payment = value.payment
  const method = Object.values(PAYMENT_METHODS).find((entry) => entry === payment.method)
  const shipping = parseShipping(value.shipping)
  if (!method || !shipping) return null
  const items: CreateOrderInput['items'] = []
  const prices: [string, number][] = []
  for (const item of value.items as unknown[]) {
    if (
      !record(item) ||
      !keys(item, ['productId', 'quantity']) ||
      !documentId(item.productId) ||
      typeof item.quantity !== 'number' ||
      !Number.isSafeInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > MAX_CART_QUANTITY ||
      items.some(({ productId }) => productId === item.productId)
    )
      return null
    const price = Object.prototype.hasOwnProperty.call(value.review.prices, item.productId)
      ? value.review.prices[item.productId]
      : undefined
    if (!isValidMoneyAmount(price) || price > 1_000_000_000) return null
    items.push({ productId: item.productId, quantity: item.quantity })
    prices.push([item.productId, price])
  }
  if (Object.keys(value.review.prices).length !== items.length) return null
  items.sort((a, b) => (a.productId < b.productId ? -1 : a.productId > b.productId ? 1 : 0))
  prices.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  return {
    checkoutId: value.checkoutId.toLowerCase(),
    items,
    shipping,
    payment: { method, simulated: true },
    review: { prices: Object.fromEntries(prices), shippingInCents: value.review.shippingInCents },
    cartRevision: value.cartRevision,
    ...(value.requireCurrentCart === true ? { requireCurrentCart: true } : {}),
  }
}
