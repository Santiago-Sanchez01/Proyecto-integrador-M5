import { CART_ACTIONS, MAX_CART_LINES, MAX_CART_QUANTITY } from '../constants/cart'
import { validateCartItems } from '../data/documents'
import type { CartAction, CartState } from '../types'
import { canAddToCart, createCartItem } from '../utils/cart.utils'

export const emptyCart: CartState = { items: [] }

export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case CART_ACTIONS.ADD_ITEM: {
      const { product, quantity } = action.payload
      const existing = state.items.find(({ productId }) => productId === product.id)
      const current = existing?.quantity ?? 0
      if (
        !canAddToCart(product, quantity, current) ||
        current + quantity > MAX_CART_QUANTITY ||
        (!existing && state.items.length >= MAX_CART_LINES)
      )
        return state
      const next = createCartItem(product, current + quantity)
      return {
        items: existing
          ? state.items.map((item) => (item === existing ? next : item))
          : [...state.items, next],
      }
    }
    case CART_ACTIONS.REMOVE_ITEM: {
      const items = state.items.filter(({ productId }) => productId !== action.payload.productId)
      return items.length === state.items.length ? state : { items }
    }
    case CART_ACTIONS.UPDATE_QUANTITY: {
      const { productId, quantity } = action.payload
      if (quantity === 0)
        return cartReducer(state, { type: CART_ACTIONS.REMOVE_ITEM, payload: { productId } })
      const current = state.items.find((item) => item.productId === productId)
      if (
        !current ||
        !Number.isSafeInteger(quantity) ||
        quantity < 1 ||
        quantity > MAX_CART_QUANTITY ||
        quantity > current.stock ||
        quantity === current.quantity
      )
        return state
      return { items: state.items.map((item) => (item === current ? { ...item, quantity } : item)) }
    }
    case CART_ACTIONS.CLEAR_CART:
      return state.items.length ? emptyCart : state
    case CART_ACTIONS.SET_ITEMS:
      return validateCartItems(action.payload.items) ? { items: [...action.payload.items] } : state
  }
}
