import { useState } from 'react'
import { useCart } from '../contexts/cart-context'
import { MAX_CART_QUANTITY } from '../constants/cart'
import type { Product } from '../types'

export function useProductQuantity(product: Product) {
  const cart = useCart()
  const [requested, setRequested] = useState(1)
  const inCart = cart.items.find(({ productId }) => productId === product.id)?.quantity ?? 0
  const remaining = product.active
    ? Math.max(0, Math.min(product.stock, MAX_CART_QUANTITY) - inCart)
    : 0
  const quantity = Math.min(requested, Math.max(1, remaining))
  return { cart, quantity, setRequested, inCart, remaining }
}
