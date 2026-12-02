import { CART_STORAGE_KEY, CART_STORAGE_VERSION } from '../constants/cart'
import { validateCartItems } from '../data/documents'
import type { CartItem, PersistedGuestCart } from '../types'

export function decodeGuestCart(raw: string | null): CartItem[] {
  if (raw === null) return []
  try {
    const value: unknown = JSON.parse(raw)
    if (
      typeof value !== 'object' ||
      value === null ||
      !('version' in value) ||
      value.version !== CART_STORAGE_VERSION ||
      !('updatedAt' in value) ||
      typeof value.updatedAt !== 'string' ||
      !Number.isFinite(Date.parse(value.updatedAt)) ||
      new Date(value.updatedAt).toISOString() !== value.updatedAt ||
      !('items' in value) ||
      !validateCartItems(value.items)
    )
      return []
    return value.items
  } catch {
    return []
  }
}

export function readGuestCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY)
    return { raw, items: decodeGuestCart(raw), available: true }
  } catch {
    return { raw: null, items: [], available: false }
  }
}

export function persistGuestCart(items: CartItem[]) {
  try {
    const stored: PersistedGuestCart = {
      version: CART_STORAGE_VERSION,
      items,
      updatedAt: new Date().toISOString(),
    }
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(stored))
    return true
  } catch {
    return false
  }
}

export function reconcileGuestStorage(raw: string | null, remaining: CartItem[]) {
  try {
    if (localStorage.getItem(CART_STORAGE_KEY) !== raw) return true
    if (remaining.length) return persistGuestCart(remaining)
    localStorage.removeItem(CART_STORAGE_KEY)
    return true
  } catch {
    // Retrying the same merge is safe if storage cannot be cleared.
    return false
  }
}
