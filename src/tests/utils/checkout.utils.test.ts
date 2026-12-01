import { describe, expect, it } from 'vitest'

import { calculateCheckoutTotals } from '../../utils/checkout.utils'

import { createMockCartItem } from '../fixtures/cart.fixture'

describe('calculateCheckoutTotals', () => {
  it('calculates totals for a single product', () => {
    const items = [createMockCartItem()]

    expect(calculateCheckoutTotals(items, 500000)).toEqual({
      subtotalInCents: 4999000,
      shippingInCents: 500000,
      totalInCents: 5499000,
      currency: 'ARS',
    })
  })

  it('calculates totals for multiple products and quantities', () => {
    const items = [
      createMockCartItem({
        productId: 'comic-001',
        unitPriceInCents: 4999000,
        quantity: 2,
      }),
      createMockCartItem({
        productId: 'comic-002',
        unitPriceInCents: 2499000,
        quantity: 1,
      }),
    ]

    expect(calculateCheckoutTotals(items, 500000)).toEqual({
      subtotalInCents: 12497000,
      shippingInCents: 500000,
      totalInCents: 12997000,
      currency: 'ARS',
    })
  })

  it('supports free shipping', () => {
    const items = [createMockCartItem()]

    expect(calculateCheckoutTotals(items, 0)).toEqual({
      subtotalInCents: 4999000,
      shippingInCents: 0,
      totalInCents: 4999000,
      currency: 'ARS',
    })
  })

  it('returns zero totals for an empty cart with free shipping', () => {
    expect(calculateCheckoutTotals([], 0)).toEqual({
      subtotalInCents: 0,
      shippingInCents: 0,
      totalInCents: 0,
      currency: 'ARS',
    })
  })

  it('calculates shipping for an empty cart', () => {
    expect(calculateCheckoutTotals([], 500000)).toEqual({
      subtotalInCents: 0,
      shippingInCents: 500000,
      totalInCents: 500000,
      currency: 'ARS',
    })
  })

  it('supports products with zero price', () => {
    const items = [
      createMockCartItem({
        unitPriceInCents: 0,
        quantity: 2,
      }),
    ]

    expect(calculateCheckoutTotals(items, 500000)).toEqual({
      subtotalInCents: 0,
      shippingInCents: 500000,
      totalInCents: 500000,
      currency: 'ARS',
    })
  })

  it('preserves integer cents during calculations', () => {
    const items = [
      createMockCartItem({
        unitPriceInCents: 33,
        quantity: 3,
      }),
    ]

    expect(calculateCheckoutTotals(items, 1)).toEqual({
      subtotalInCents: 99,
      shippingInCents: 1,
      totalInCents: 100,
      currency: 'ARS',
    })
  })

  it.each([-1, 1.5, NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER + 1])(
    'rejects invalid shipping amount %s',
    (shippingInCents) => {
      const items = [createMockCartItem()]

      expect(() => calculateCheckoutTotals(items, shippingInCents)).toThrow(RangeError)
    },
  )

  it.each([0, -1, 1.5, NaN, Infinity])('rejects invalid cart quantity %s', (quantity) => {
    const items = [createMockCartItem({ quantity })]

    expect(() => calculateCheckoutTotals(items, 0)).toThrow(RangeError)
  })

  it.each([-1, 1.5, NaN, Infinity])('rejects invalid product price %s', (unitPriceInCents) => {
    const items = [createMockCartItem({ unitPriceInCents })]

    expect(() => calculateCheckoutTotals(items, 0)).toThrow(RangeError)
  })

  it('rejects unsafe checkout totals', () => {
    const items = [
      createMockCartItem({
        unitPriceInCents: Number.MAX_SAFE_INTEGER,
      }),
    ]

    expect(() => calculateCheckoutTotals(items, 1)).toThrow(RangeError)
  })

  it('rejects unsafe cart line subtotals', () => {
    const items = [
      createMockCartItem({
        unitPriceInCents: Number.MAX_SAFE_INTEGER,
        quantity: 2,
      }),
    ]

    expect(() => calculateCheckoutTotals(items, 0)).toThrow(RangeError)
  })

  it('accepts the maximum safe monetary total', () => {
    const items = [
      createMockCartItem({
        unitPriceInCents: Number.MAX_SAFE_INTEGER - 1,
      }),
    ]

    expect(calculateCheckoutTotals(items, 1).totalInCents).toBe(Number.MAX_SAFE_INTEGER)
  })

  it('does not mutate the original cart items', () => {
    const items = [
      createMockCartItem({ quantity: 2 }),
      createMockCartItem({
        productId: 'comic-002',
        quantity: 3,
      }),
    ]

    const original = structuredClone(items)

    calculateCheckoutTotals(items, 500000)

    expect(items).toEqual(original)
  })

  it('accepts a readonly array of cart items', () => {
    const items = Object.freeze([Object.freeze(createMockCartItem())])

    expect(calculateCheckoutTotals(items, 500000).totalInCents).toBe(5499000)
  })
})
