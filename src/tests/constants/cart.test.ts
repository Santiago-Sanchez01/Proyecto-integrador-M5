import { describe, expect, it } from 'vitest'

import {
  CART_ACTIONS,
  CART_STORAGE_KEY,
  CART_STORAGE_VERSION,
  MIN_CART_QUANTITY,
} from '../../constants/cart'

describe('Cart constants', () => {
  it('defines the supported cart actions', () => {
    expect(CART_ACTIONS).toEqual({
      ADD_ITEM: 'ADD_ITEM',
      REMOVE_ITEM: 'REMOVE_ITEM',
      UPDATE_QUANTITY: 'UPDATE_QUANTITY',
      CLEAR_CART: 'CLEAR_CART',
      SET_ITEMS: 'SET_ITEMS',
    })
  })

  it('defines unique cart action identifiers', () => {
    const actions = Object.values(CART_ACTIONS)

    expect(new Set(actions).size).toBe(actions.length)
  })

  it('defines a namespaced guest cart storage key', () => {
    expect(CART_STORAGE_KEY).toBe('comic-vault:guest-cart:v2')
  })

  it('defines the initial cart storage version', () => {
    expect(CART_STORAGE_VERSION).toBe(2)
  })

  it('defines one unit as the minimum cart quantity', () => {
    expect(MIN_CART_QUANTITY).toBe(1)
  })
})
