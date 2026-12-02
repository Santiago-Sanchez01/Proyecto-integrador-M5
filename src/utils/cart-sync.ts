import { MAX_CART_LINES, MAX_CART_QUANTITY } from '../constants/cart'
import type { CartItem, Product } from '../types'
import { createCartItem } from './cart.utils'

export function revalidateCart(items: readonly CartItem[], products: readonly Product[]) {
  const byId = new Map(products.map((product) => [product.id, product]))
  return items.flatMap((item) => {
    const product = byId.get(item.productId)
    const quantity = Math.min(item.quantity, product?.stock ?? 0, MAX_CART_QUANTITY)
    return product?.active && quantity > 0 ? [createCartItem(product, quantity)] : []
  })
}

export function mergeCarts(account: readonly CartItem[], guest: readonly CartItem[]) {
  const merged = new Map(account.map((item) => [item.productId, item]))
  for (const item of guest) {
    const existing = merged.get(item.productId)
    if (existing)
      merged.set(item.productId, { ...item, quantity: Math.max(existing.quantity, item.quantity) })
    else if (merged.size < MAX_CART_LINES) merged.set(item.productId, item)
  }
  return [...merged.values()]
}

export function cartChanged(before: readonly CartItem[], after: readonly CartItem[]) {
  return (
    before.length !== after.length ||
    before.some(
      (item, index) =>
        item.productId !== after[index]?.productId ||
        item.quantity !== after[index]?.quantity ||
        item.unitPriceInCents !== after[index]?.unitPriceInCents ||
        item.stock !== after[index]?.stock,
    )
  )
}
