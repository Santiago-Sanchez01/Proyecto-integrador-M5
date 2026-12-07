import { validateCartItems } from '../data/documents.js'
import type { CartItem } from '../types/index.js'
import { cartRevision, documentId, record, requestId } from './checkout-validation.js'

export const CART_BODY_LIMIT = 64 * 1024

export interface CartWrite {
  id: string
  startedAt: number
  revision: string | null
  items: CartItem[]
}

export function parseCartWrite(value: unknown): CartWrite | null {
  if (
    !record(value) ||
    Object.keys(value).length !== 4 ||
    !requestId(value.id) ||
    typeof value.startedAt !== 'number' ||
    !Number.isSafeInteger(value.startedAt) ||
    !cartRevision(value.revision) ||
    !validateCartItems(value.items) ||
    !value.items.every(
      (item) =>
        documentId(item.productId) &&
        Object.keys(item).length === 8 &&
        (!item.image ||
          Object.keys(item.image).every((key) => ['url', 'alt', 'storageKey'].includes(key))),
    )
  )
    return null
  return {
    id: value.id.toLowerCase(),
    startedAt: value.startedAt,
    revision: value.revision,
    items: value.items,
  }
}
