import { createContext, useContext } from 'react'
import type { CartContextValue } from '../types'

type ShoppingCart = CartContextValue & {
  canEdit: boolean
  retry: () => void
  drawerOpen: boolean
  openDrawer: () => void
  closeDrawer: () => void
  notice: string | null
  dismissNotice: () => void
}

export const CartContext = createContext<ShoppingCart | null>(null)

export function useCart() {
  const cart = useContext(CartContext)
  if (!cart) throw new Error('CartProvider is required')
  return cart
}
