import type { CartItem, CartSummary } from '../types/cart.types.js'

import type { Product } from '../types/product.types.js'

import { calculateLineSubtotal, sumMoneyAmounts } from './money.utils.js'

import { isValidMoneyAmount, isValidQuantity, isValidStock } from './validation.utils.js'

export function canAddToCart(product: Product, quantity: number, currentQuantity = 0): boolean {
  return (
    product.active &&
    isValidStock(product.stock) &&
    isValidMoneyAmount(product.priceInCents) &&
    isValidQuantity(quantity) &&
    isValidStock(currentQuantity) &&
    Number.isSafeInteger(currentQuantity + quantity) &&
    currentQuantity + quantity <= product.stock
  )
}

export function createCartItem(product: Product, quantity = 1): CartItem {
  if (!canAddToCart(product, quantity)) {
    throw new RangeError('Product cannot be added to cart')
  }

  const image = product.images[0]

  return {
    productId: product.id,
    name: product.name,
    category: product.category,
    image: image ? { ...image } : null,
    unitPriceInCents: product.priceInCents,
    currency: product.currency,
    quantity,
    stock: product.stock,
  }
}

export function calculateCartSummary(items: readonly CartItem[]): CartSummary {
  const totalItems = items.reduce((total, item) => {
    if (!isValidQuantity(item.quantity)) {
      throw new RangeError('Invalid cart quantity')
    }

    const result = total + item.quantity

    if (!Number.isSafeInteger(result)) {
      throw new RangeError('Invalid cart item count')
    }

    return result
  }, 0)

  const subtotalInCents = sumMoneyAmounts(
    items.map((item) => calculateLineSubtotal(item.unitPriceInCents, item.quantity)),
  )

  return {
    totalItems,
    distinctItems: items.length,
    subtotalInCents,
    currency: 'ARS',
  }
}
