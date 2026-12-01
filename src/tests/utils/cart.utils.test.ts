import { describe, expect, it } from 'vitest'

import { canAddToCart, createCartItem, calculateCartSummary } from '../../utils/cart.utils'

import { createMockProduct } from '../fixtures/product.fixture'
import { createMockCartItem } from '../fixtures/cart.fixture'

describe('canAddToCart', () => {
  it('accepts an active product with available stock', () => {
    expect(canAddToCart(createMockProduct(), 1)).toBe(true)
  })

  it('accepts a quantity equal to available stock', () => {
    const product = createMockProduct({ stock: 5 })

    expect(canAddToCart(product, 5)).toBe(true)
  })

  it('rejects inactive products', () => {
    const product = createMockProduct({ active: false })

    expect(canAddToCart(product, 1)).toBe(false)
  })

  it('rejects products without stock', () => {
    const product = createMockProduct({ stock: 0 })

    expect(canAddToCart(product, 1)).toBe(false)
  })

  it('rejects quantities greater than available stock', () => {
    const product = createMockProduct({ stock: 3 })

    expect(canAddToCart(product, 4)).toBe(false)
  })

  it('accepts additional units within available stock', () => {
    const product = createMockProduct({ stock: 10 })

    expect(canAddToCart(product, 3, 5)).toBe(true)
  })

  it('accepts additional units reaching the stock limit', () => {
    const product = createMockProduct({ stock: 10 })

    expect(canAddToCart(product, 3, 7)).toBe(true)
  })

  it('rejects additional units exceeding available stock', () => {
    const product = createMockProduct({ stock: 10 })

    expect(canAddToCart(product, 3, 8)).toBe(false)
  })

  it.each([0, -1, 1.5, NaN, Infinity, -Infinity])(
    'rejects invalid requested quantity %s',
    (quantity) => {
      expect(canAddToCart(createMockProduct(), quantity)).toBe(false)
    },
  )

  it.each([-1, 1.5, NaN, Infinity])('rejects invalid product stock %s', (stock) => {
    const product = createMockProduct({ stock })

    expect(canAddToCart(product, 1)).toBe(false)
  })

  it.each([-1, 1.5, NaN, Infinity])('rejects invalid product price %s', (priceInCents) => {
    const product = createMockProduct({ priceInCents })

    expect(canAddToCart(product, 1)).toBe(false)
  })

  it.each([-1, 1.5, NaN, Infinity])('rejects invalid current quantity %s', (currentQuantity) => {
    expect(canAddToCart(createMockProduct(), 1, currentQuantity)).toBe(false)
  })

  it('accepts products with zero price', () => {
    const product = createMockProduct({ priceInCents: 0 })

    expect(canAddToCart(product, 1)).toBe(true)
  })

  it('rejects unsafe accumulated quantities', () => {
    const product = createMockProduct({
      stock: Number.MAX_SAFE_INTEGER,
    })

    expect(canAddToCart(product, 1, Number.MAX_SAFE_INTEGER)).toBe(false)
  })

  it('does not mutate the original product', () => {
    const product = createMockProduct()
    const original = structuredClone(product)

    canAddToCart(product, 2)

    expect(product).toEqual(original)
  })
})

describe('createCartItem', () => {
  it('transforms a product into a cart item', () => {
    const product = createMockProduct()

    expect(createCartItem(product, 2)).toEqual({
      productId: product.id,
      name: product.name,
      category: product.category,
      image: product.images[0],
      unitPriceInCents: product.priceInCents,
      currency: product.currency,
      quantity: 2,
      stock: product.stock,
    })
  })

  it('uses one unit as the default quantity', () => {
    const item = createCartItem(createMockProduct())

    expect(item.quantity).toBe(1)
  })

  it('preserves the requested quantity', () => {
    const item = createCartItem(createMockProduct(), 4)

    expect(item.quantity).toBe(4)
  })

  it('uses the first product image', () => {
    const product = createMockProduct()

    product.images.push({
      url: 'https://example.com/second.webp',
      alt: 'Alternative product image',
    })

    const item = createCartItem(product)

    expect(item.image).toEqual(product.images[0])
  })

  it('returns null when the product has no images', () => {
    const product = createMockProduct({ images: [] })

    expect(createCartItem(product).image).toBeNull()
  })

  it('creates an independent copy of the product image', () => {
    const product = createMockProduct()
    const item = createCartItem(product)

    expect(item.image).toEqual(product.images[0])
    expect(item.image).not.toBe(product.images[0])
  })

  it('rejects inactive products', () => {
    const product = createMockProduct({ active: false })

    expect(() => createCartItem(product)).toThrow('Product cannot be added to cart')
  })

  it('rejects products without stock', () => {
    const product = createMockProduct({ stock: 0 })

    expect(() => createCartItem(product)).toThrow(RangeError)
  })

  it('rejects quantities greater than available stock', () => {
    const product = createMockProduct({ stock: 2 })

    expect(() => createCartItem(product, 3)).toThrow(RangeError)
  })

  it.each([0, -1, 1.5, NaN, Infinity])('rejects invalid quantity %s', (quantity) => {
    expect(() => createCartItem(createMockProduct(), quantity)).toThrow(RangeError)
  })

  it('rejects products with invalid prices', () => {
    const product = createMockProduct({ priceInCents: -1 })

    expect(() => createCartItem(product)).toThrow(RangeError)
  })

  it('does not mutate the original product', () => {
    const product = createMockProduct()
    const original = structuredClone(product)

    createCartItem(product, 3)

    expect(product).toEqual(original)
  })
})

describe('calculateCartSummary', () => {
  it('returns an empty summary for an empty cart', () => {
    expect(calculateCartSummary([])).toEqual({
      totalItems: 0,
      distinctItems: 0,
      subtotalInCents: 0,
      currency: 'ARS',
    })
  })

  it('calculates the summary for one product', () => {
    const item = createMockCartItem()

    expect(calculateCartSummary([item])).toEqual({
      totalItems: 1,
      distinctItems: 1,
      subtotalInCents: 4999000,
      currency: 'ARS',
    })
  })

  it('calculates the summary for multiple units', () => {
    const item = createMockCartItem({ quantity: 3 })

    expect(calculateCartSummary([item])).toEqual({
      totalItems: 3,
      distinctItems: 1,
      subtotalInCents: 14997000,
      currency: 'ARS',
    })
  })

  it('calculates the summary for multiple distinct products', () => {
    const items = [
      createMockCartItem({
        productId: 'comic-001',
        quantity: 2,
        unitPriceInCents: 4999000,
      }),
      createMockCartItem({
        productId: 'comic-002',
        quantity: 3,
        unitPriceInCents: 2499000,
      }),
    ]

    expect(calculateCartSummary(items)).toEqual({
      totalItems: 5,
      distinctItems: 2,
      subtotalInCents: 17495000,
      currency: 'ARS',
    })
  })

  it('accepts items with zero price', () => {
    const item = createMockCartItem({
      unitPriceInCents: 0,
      quantity: 2,
    })

    expect(calculateCartSummary([item])).toEqual({
      totalItems: 2,
      distinctItems: 1,
      subtotalInCents: 0,
      currency: 'ARS',
    })
  })

  it('preserves integer cents during calculations', () => {
    const items = [
      createMockCartItem({
        productId: 'comic-001',
        unitPriceInCents: 10,
        quantity: 3,
      }),
      createMockCartItem({
        productId: 'comic-002',
        unitPriceInCents: 20,
        quantity: 1,
      }),
    ]

    expect(calculateCartSummary(items).subtotalInCents).toBe(50)
  })

  it.each([0, -1, 1.5, NaN, Infinity])('rejects invalid cart quantity %s', (quantity) => {
    const item = createMockCartItem({ quantity })

    expect(() => calculateCartSummary([item])).toThrow('Invalid cart quantity')
  })

  it.each([-1, 1.5, NaN, Infinity])('rejects invalid cart price %s', (unitPriceInCents) => {
    const item = createMockCartItem({ unitPriceInCents })

    expect(() => calculateCartSummary([item])).toThrow(RangeError)
  })

  it('rejects unsafe total item counts', () => {
    const items = [
      createMockCartItem({
        productId: 'comic-001',
        quantity: Number.MAX_SAFE_INTEGER,
        unitPriceInCents: 0,
      }),
      createMockCartItem({
        productId: 'comic-002',
        quantity: 1,
        unitPriceInCents: 0,
      }),
    ]

    expect(() => calculateCartSummary(items)).toThrow('Invalid cart item count')
  })

  it('rejects unsafe line subtotals', () => {
    const item = createMockCartItem({
      unitPriceInCents: Number.MAX_SAFE_INTEGER,
      quantity: 2,
    })

    expect(() => calculateCartSummary([item])).toThrow(RangeError)
  })

  it('rejects unsafe accumulated monetary totals', () => {
    const items = [
      createMockCartItem({
        productId: 'comic-001',
        unitPriceInCents: Number.MAX_SAFE_INTEGER,
      }),
      createMockCartItem({
        productId: 'comic-002',
        unitPriceInCents: 1,
      }),
    ]

    expect(() => calculateCartSummary(items)).toThrow(RangeError)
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

    calculateCartSummary(items)

    expect(items).toEqual(original)
  })

  it('accepts a readonly array of cart items', () => {
    const items = Object.freeze([Object.freeze(createMockCartItem())])

    expect(calculateCartSummary(items).totalItems).toBe(1)
  })
})
