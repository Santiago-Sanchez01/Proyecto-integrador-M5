import { requireUser } from '../data/firestore'
import { isValidMoneyAmount } from '../utils/validation.utils'
import { record, requestId } from '../utils/checkout-validation'
import { ORDER_STATUSES } from '../constants/orders'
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

export async function lookupCheckout(uid: string, id: string) {
  const token = await requireUser(uid).getIdToken()
  const query = new URLSearchParams({ checkoutId: id })
  const response = await fetch('/api/orders?' + query, {
    headers: { authorization: 'Bearer ' + token },
    cache: 'no-store',
    signal: AbortSignal.timeout(12000),
  })
  const result: unknown = await response.json()
  if (response.status === 404 && record(result) && result.code === 'checkout-not-found') return null
  if (
    !response.ok ||
    !record(result) ||
    typeof result.orderId !== 'string' ||
    !/^[a-f0-9]{64}$/.test(result.orderId) ||
    typeof result.cartCleaned !== 'boolean'
  )
    throw new CheckoutError('checkout-unavailable')
  const status = Object.values(ORDER_STATUSES).find((value) => value === result.status)
  if (!status) throw new CheckoutError('checkout-unavailable')
  return { orderId: result.orderId, cartCleaned: result.cartCleaned, status }
}

const markerKey = (uid: string) => 'comic-vault:pending-checkout:' + uid
const markerLifetime = 24 * 60 * 60 * 1000

function readMarker(storage: Storage, key: string) {
  const raw = storage.getItem(key)
  if (requestId(raw)) return { id: raw, createdAt: Date.now() }
  try {
    const value: unknown = JSON.parse(raw ?? 'null')
    return record(value) &&
      requestId(value.id) &&
      typeof value.createdAt === 'number' &&
      Number.isSafeInteger(value.createdAt) &&
      value.createdAt > 0
      ? { id: value.id, createdAt: value.createdAt }
      : null
  } catch {
    return null
  }
}

export function checkoutMarker(uid: string, next?: string | null, expected?: string) {
  const key = markerKey(uid)
  for (const storage of [() => localStorage, () => sessionStorage]) {
    try {
      const target = storage()
      const current = readMarker(target, key)
      if (next === undefined) {
        if (current) {
          // The legacy tab marker has no timestamp. Give it a durable age on first import.
          if (requestId(target.getItem(key))) {
            try {
              localStorage.setItem(key, JSON.stringify(current))
            } catch {
              // Retain the original tab marker if the browser blocks durable storage.
            }
          }
          return current.id
        }
      } else if (next === null) {
        if (!expected || current?.id === expected) target.removeItem(key)
      } else {
        if (current?.id !== next)
          target.setItem(key, JSON.stringify({ id: next, createdAt: Date.now() }))
        return next
      }
    } catch {
      // An account cart revision still protects purchases without browser storage.
    }
  }
  return null
}

export function expireCheckoutMarker(uid: string, verifiedAbsent: string) {
  const key = markerKey(uid)
  for (const storage of [() => localStorage, () => sessionStorage]) {
    try {
      const saved = readMarker(storage(), key)
      if (saved?.id === verifiedAbsent && Date.now() - saved.createdAt >= markerLifetime) {
        checkoutMarker(uid, null, verifiedAbsent)
        return true
      }
    } catch {
      continue
    }
  }
  return false
}

export function withCheckoutLock<T>(uid: string, operation: () => Promise<T>) {
  try {
    if (navigator.locks) return navigator.locks.request(markerKey(uid), operation)
  } catch {
    // Some contexts disable Web Locks. Firestore still atomically compares the cart revision.
  }
  return operation()
}
