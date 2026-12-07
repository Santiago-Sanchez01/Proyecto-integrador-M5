export const CART_ACTIONS = {
  ADD_ITEM: 'ADD_ITEM',
  REMOVE_ITEM: 'REMOVE_ITEM',
  UPDATE_QUANTITY: 'UPDATE_QUANTITY',
  CLEAR_CART: 'CLEAR_CART',
  SET_ITEMS: 'SET_ITEMS',
} as const

export const LEGACY_CART_STORAGE_KEY = 'comic-vault:guest-cart'
export const CART_STORAGE_KEY = 'comic-vault:guest-cart:v2'

export const CART_STORAGE_VERSION = 2

export const MIN_CART_QUANTITY = 1

export const LEGACY_CART_LINES = 4
export const MAX_CART_LINES = 12
export const CART_DOCUMENT_VERSION = 2
export const CART_WRITE_WINDOW_MS = 5 * 60 * 1000
export const MAX_CART_QUANTITY = 99
