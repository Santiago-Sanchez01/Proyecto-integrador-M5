import { describe, expect, it } from 'vitest'

import { calculateLineSubtotal, formatPrice, sumMoneyAmounts } from '../../utils/money.utils'

describe('formatPrice', () => {
  it('formats Argentine pesos from cents', () => {
    const result = formatPrice(4999000)

    expect(result.replace(/\s/g, '')).toBe('$49.990,00')
  })

  it('formats zero correctly', () => {
    const result = formatPrice(0)

    expect(result.replace(/\s/g, '')).toBe('$0,00')
  })

  it('preserves decimal cents', () => {
    const result = formatPrice(123456)

    expect(result.replace(/\s/g, '')).toBe('$1.234,56')
  })

  it('accepts an explicit currency', () => {
    expect(formatPrice(100, 'ARS')).toBe(formatPrice(100))
  })

  it.each([-1, 1.5, NaN, Infinity])('rejects invalid price %s', (price) => {
    expect(() => formatPrice(price)).toThrow('Invalid monetary amount')
  })
})

describe('calculateLineSubtotal', () => {
  it('calculates the subtotal for multiple units', () => {
    expect(calculateLineSubtotal(4999000, 2)).toBe(9998000)
  })

  it('accepts a zero unit price', () => {
    expect(calculateLineSubtotal(0, 5)).toBe(0)
  })

  it('preserves integer cents during multiplication', () => {
    expect(calculateLineSubtotal(1999, 3)).toBe(5997)
  })

  it.each([-1, 1.5, NaN, Infinity])('rejects invalid unit price %s', (price) => {
    expect(() => calculateLineSubtotal(price, 1)).toThrow('Invalid unit price')
  })

  it.each([0, -1, 1.5, NaN, Infinity])('rejects invalid quantity %s', (quantity) => {
    expect(() => calculateLineSubtotal(1000, quantity)).toThrow('Invalid quantity')
  })

  it('rejects an unsafe subtotal', () => {
    expect(() => calculateLineSubtotal(Number.MAX_SAFE_INTEGER, 2)).toThrow('Invalid subtotal')
  })
})

describe('sumMoneyAmounts', () => {
  it('sums multiple monetary amounts', () => {
    expect(sumMoneyAmounts([1000, 2000, 3000])).toBe(6000)
  })

  it('returns zero for an empty array', () => {
    expect(sumMoneyAmounts([])).toBe(0)
  })

  it('accepts zero amounts', () => {
    expect(sumMoneyAmounts([0, 100, 0])).toBe(100)
  })

  it('preserves the maximum safe integer', () => {
    expect(sumMoneyAmounts([Number.MAX_SAFE_INTEGER, 0])).toBe(Number.MAX_SAFE_INTEGER)
  })

  it.each([-1, 1.5, NaN, Infinity])('rejects invalid monetary amount %s', (amount) => {
    expect(() => sumMoneyAmounts([1000, amount])).toThrow('Invalid monetary amount')
  })

  it('rejects an unsafe monetary total', () => {
    expect(() => sumMoneyAmounts([Number.MAX_SAFE_INTEGER, 1])).toThrow('Invalid monetary total')
  })

  it('does not mutate the original amounts', () => {
    const amounts = Object.freeze([100, 200, 300])

    expect(sumMoneyAmounts(amounts)).toBe(600)
    expect(amounts).toEqual([100, 200, 300])
  })
})
