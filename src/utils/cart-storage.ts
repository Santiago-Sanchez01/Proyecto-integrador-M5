import {
  CART_STORAGE_KEY,
  CART_STORAGE_VERSION,
  LEGACY_CART_LINES,
  LEGACY_CART_STORAGE_KEY,
} from '../constants/cart'
import { validateCartItems } from '../data/documents'
import type { CartItem, PersistedGuestCart } from '../types'

const mergeKey = CART_STORAGE_KEY + ':merge'

export function claimGuestCart(uid: string, raw: string | null) {
  if (!raw) return true
  const claim = uid + '\n' + raw
  const existing = localStorage.getItem(mergeKey)
  if (existing?.endsWith('\n' + raw) && existing !== claim) return false
  localStorage.setItem(mergeKey, claim)
  return true
}

export function decodeGuestCart(raw: string | null): CartItem[] {
  if (raw === null) return []
  try {
    const value: unknown = JSON.parse(raw)
    if (
      typeof value !== 'object' ||
      value === null ||
      !('version' in value) ||
      (value.version !== CART_STORAGE_VERSION && value.version !== 1) ||
      !('updatedAt' in value) ||
      typeof value.updatedAt !== 'string' ||
      !Number.isFinite(Date.parse(value.updatedAt)) ||
      new Date(value.updatedAt).toISOString() !== value.updatedAt ||
      !('items' in value) ||
      !validateCartItems(value.items) ||
      (value.version === 1 && value.items.length > LEGACY_CART_LINES)
    )
      return []
    return value.items
  } catch {
    return []
  }
}

const storedCart = () =>
  localStorage.getItem(CART_STORAGE_KEY) ?? localStorage.getItem(LEGACY_CART_STORAGE_KEY)

export function readGuestCart() {
  try {
    const raw = storedCart()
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

export function reconcileGuestStorage(raw: string | null, remaining: CartItem[], uid?: string) {
  try {
    if (storedCart() !== raw) return true
    if (uid && raw && localStorage.getItem(mergeKey) !== uid + '\n' + raw) return true
    if (!persistGuestCart(remaining)) return false
    if (uid) localStorage.removeItem(mergeKey)
    return true
  } catch {
    // Retrying the same merge is safe if storage cannot be cleared.
    return false
  }
}
