import { describe, expect, it } from 'vitest'
import {
  CART_ACTIONS,
  CART_STORAGE_KEY,
  CART_STORAGE_VERSION,
  LEGACY_CART_STORAGE_KEY,
  MAX_CART_LINES,
} from '../../constants/cart'
import { cartReducer, emptyCart } from '../../reducers/cartReducer'
import { calculateCartSummary, createCartItem } from '../../utils/cart.utils'
import { decodeGuestCart, persistGuestCart, readGuestCart } from '../../utils/cart-storage'
import { mergeCarts, revalidateCart } from '../../utils/cart-sync'
import { createMockProduct } from '../fixtures/product.fixture'

const product = createMockProduct({ stock: 3 })
const add = (quantity: number, candidate = product) => ({
  type: CART_ACTIONS.ADD_ITEM,
  payload: { product: candidate, quantity },
})
const item = createCartItem(product)
const changeQuantity = (quantity: number) => ({
  type: CART_ACTIONS.UPDATE_QUANTITY,
  payload: { productId: product.id, quantity },
})
const initial = cartReducer(emptyCart, add(1))

describe('cart reducer and persistence', () => {
  it('adds and increments without mutating input or duplicating lines', () => {
    Object.freeze(initial.items)
    const result = cartReducer(initial, add(2))
    expect(initial.items[0].quantity).toBe(1)
    expect(result.items[0].quantity).toBe(3)
    expect(calculateCartSummary(result.items)).toEqual({
      totalItems: 3,
      distinctItems: 1,
      subtotalInCents: product.priceInCents * 3,
      currency: 'ARS',
    })
  })
  it.each([-2, 0.1, Number.NaN, 4])(
    'rejects addition and update for invalid or excessive quantity %s',
    (quantity) => {
      expect(cartReducer(initial, add(quantity))).toBe(initial)
      expect(cartReducer(initial, changeQuantity(quantity))).toBe(initial)
    },
  )
  it('updates quantities, removes on zero, clears and replaces valid lists', () => {
    expect(cartReducer(initial, changeQuantity(2)).items[0].quantity).toBe(2)
    expect(cartReducer(initial, changeQuantity(0))).toEqual(emptyCart)
    expect(
      cartReducer(initial, { type: CART_ACTIONS.REMOVE_ITEM, payload: { productId: product.id } }),
    ).toEqual(emptyCart)
    expect(cartReducer(initial, { type: CART_ACTIONS.CLEAR_CART })).toEqual(emptyCart)
    expect(
      cartReducer(emptyCart, { type: CART_ACTIONS.SET_ITEMS, payload: { items: [item] } }),
    ).toEqual(initial)
    expect(
      cartReducer(emptyCart, { type: CART_ACTIONS.SET_ITEMS, payload: { items: [item, item] } }),
    ).toBe(emptyCart)
  })
  it('rejects inactive products and a line beyond the configured capacity', () => {
    expect(cartReducer(initial, add(1, { ...product, active: false }))).toBe(initial)
    const filled = Array.from({ length: MAX_CART_LINES }, (_, index) =>
      add(1, { ...product, id: 'item-' + index }),
    ).reduce(cartReducer, emptyCart)
    expect(cartReducer(filled, add(1))).toBe(filled)
  })
  it('restores guest snapshots and discards corrupt JSON, versions and invalid stock fields', () => {
    expect(persistGuestCart([item])).toBe(true)
    expect(readGuestCart().items).toEqual([item])
    expect(decodeGuestCart('{')).toEqual([])
    const raw = {
      version: CART_STORAGE_VERSION + 1,
      updatedAt: new Date().toISOString(),
      items: [item],
    }
    expect(decodeGuestCart(JSON.stringify(raw))).toEqual([])
    localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify({ ...raw, version: CART_STORAGE_VERSION, items: [{ ...item, stock: -1 }] }),
    )
    expect(readGuestCart().items).toEqual([])
  })
  it('reads the legacy four-line key and never resurrects it after clearing the new cart', () => {
    localStorage.setItem(
      LEGACY_CART_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        updatedAt: new Date().toISOString(),
        items: [item],
      }),
    )
    expect(readGuestCart().items).toEqual([item])
    expect(persistGuestCart([])).toBe(true)
    expect(readGuestCart().items).toEqual([])
    expect(localStorage.getItem(LEGACY_CART_STORAGE_KEY)).not.toBeNull()
  })
  it('refreshes price and caps stock, then merges idempotently with account priority', () => {
    const valid = revalidateCart(
      [{ ...item, quantity: 3 }],
      [{ ...product, stock: 2, priceInCents: 100 }],
    )
    expect(valid[0]).toMatchObject({ quantity: 2, stock: 2, unitPriceInCents: 100 })
    expect(revalidateCart([item], [{ ...product, active: false }])).toEqual([])
    const account = [{ ...item, quantity: 1 }]
    const merged = mergeCarts(account, valid)
    expect(merged[0].quantity).toBe(2)
    expect(mergeCarts(merged, valid)).toEqual(merged)
  })
})
