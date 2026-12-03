import type { CART_ACTIONS, CART_STORAGE_VERSION } from '../constants/cart.js'

import type { Currency, EntityId, ProductImage } from './common.types.js'

import type { Product, ProductCategory } from './product.types.js'

export interface CartItem {
  productId: EntityId
  name: string
  category: ProductCategory
  image: ProductImage | null
  unitPriceInCents: number
  currency: Currency
  quantity: number
  stock: number
}

export interface Cart {
  userId: EntityId
  items: CartItem[]
  updatedAt: Date
}

export interface CartState {
  items: CartItem[]
}

export interface CartSummary {
  totalItems: number
  distinctItems: number
  subtotalInCents: number
  currency: Currency
}

export interface PersistedGuestCart {
  version: typeof CART_STORAGE_VERSION
  items: CartItem[]
  updatedAt: string
}

export type CartAction =
  | {
      type: typeof CART_ACTIONS.ADD_ITEM
      payload: {
        product: Product
        quantity: number
      }
    }
  | {
      type: typeof CART_ACTIONS.REMOVE_ITEM
      payload: {
        productId: EntityId
      }
    }
  | {
      type: typeof CART_ACTIONS.UPDATE_QUANTITY
      payload: {
        productId: EntityId
        quantity: number
      }
    }
  | {
      type: typeof CART_ACTIONS.CLEAR_CART
    }
  | {
      type: typeof CART_ACTIONS.SET_ITEMS
      payload: {
        items: CartItem[]
      }
    }

export interface CartActions {
  addItem: (product: Product, quantity?: number) => void
  removeItem: (productId: EntityId) => void
  updateQuantity: (productId: EntityId, quantity: number) => void
  clearCart: () => void
}

export type CartSyncStatus = 'idle' | 'loading' | 'syncing' | 'error'

export interface CartContextValue extends CartState, CartActions {
  summary: CartSummary
  syncStatus: CartSyncStatus
  error: string | null
}
