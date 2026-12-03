import { requireUser } from '../data/firestore'
import { isValidMoneyAmount } from '../utils/validation.utils'
import { record } from '../utils/checkout-validation'
import type { CheckoutReceipt, CheckoutRequest, CheckoutReview } from '../utils/checkout-validation'

export class CheckoutError extends Error {
  code: string
  review?: CheckoutReview
  constructor(code: string, review?: CheckoutReview) {
    super(code)
    this.code = code
    this.review = review
  }
}

export async function submitOrder(uid: string, input: CheckoutRequest): Promise<CheckoutReceipt> {
  const token = await requireUser(uid).getIdToken()
  const response = await fetch('/api/orders', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(20000),
  })
  const result: unknown = await response.json()
  if (!record(result)) throw new CheckoutError('checkout-unavailable')
  if (!response.ok) {
    const details = result.details
    if (
      result.code === 'price-changed' &&
      record(details) &&
      record(details.prices) &&
      isValidMoneyAmount(details.shippingInCents)
    ) {
      const expected = details.prices
      const entries: [string, number][] = []
      for (const { productId } of input.items) {
        const amount = expected[productId]
        if (!isValidMoneyAmount(amount)) throw new CheckoutError('checkout-unavailable')
        entries.push([productId, amount])
      }
      throw new CheckoutError('price-changed', {
        prices: Object.fromEntries(entries),
        shippingInCents: details.shippingInCents,
      })
    }
    throw new CheckoutError(typeof result.code === 'string' ? result.code : 'checkout-unavailable')
  }
  if (
    typeof result.orderId !== 'string' ||
    !/^[a-f0-9]{64}$/.test(result.orderId) ||
    typeof result.cartCleaned !== 'boolean'
  )
    throw new CheckoutError('checkout-unavailable')
  return { orderId: result.orderId, cartCleaned: result.cartCleaned }
}

export async function recoveryOrderId(uid: string, checkoutId: string) {
  const hash = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(JSON.stringify([uid, checkoutId])),
  )
  return [...new Uint8Array(hash)].map((value) => value.toString(16).padStart(2, '0')).join('')
}

export function checkoutMarker(uid: string, next?: string | null) {
  const key = 'comic-vault:pending-checkout:' + uid
  try {
    if (next === null) sessionStorage.removeItem(key)
    else if (next !== undefined) sessionStorage.setItem(key, next)
    const saved = sessionStorage.getItem(key)
    return saved && /^[0-9a-f-]{36}$/.test(saved) ? saved : null
  } catch {
    return null
  }
}
