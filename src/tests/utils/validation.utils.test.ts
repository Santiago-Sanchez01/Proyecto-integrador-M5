import { describe, expect, it } from 'vitest'

import {
  isNonEmptyString,
  isValidMoneyAmount,
  isValidQuantity,
  isValidStock,
} from '../../utils/validation.utils'

const invalidNumericValues: unknown[] = [
  -1,
  1.5,
  NaN,
  Infinity,
  -Infinity,
  Number.MAX_SAFE_INTEGER + 1,
  '10',
  null,
  undefined,
  true,
  {},
  [],
]

describe('isValidMoneyAmount', () => {
  it.each([0, 1, 100, 4999000, Number.MAX_SAFE_INTEGER])(
    'accepts valid monetary amount %s',
    (value) => {
      expect(isValidMoneyAmount(value)).toBe(true)
    },
  )

  it.each(invalidNumericValues.map((value) => [value]))(
    'rejects invalid monetary amount %s',
    (value) => {
      expect(isValidMoneyAmount(value)).toBe(false)
    },
  )
})

describe('isValidQuantity', () => {
  it.each([1, 2, 10, Number.MAX_SAFE_INTEGER])('accepts valid quantity %s', (value) => {
    expect(isValidQuantity(value)).toBe(true)
  })

  it.each([0, ...invalidNumericValues].map((value) => [value]))(
    'rejects invalid quantity %s',
    (value) => {
      expect(isValidQuantity(value)).toBe(false)
    },
  )
})

describe('isValidStock', () => {
  it.each([0, 1, 10, Number.MAX_SAFE_INTEGER])('accepts valid stock %s', (value) => {
    expect(isValidStock(value)).toBe(true)
  })

  it.each(invalidNumericValues.map((value) => [value]))('rejects invalid stock %s', (value) => {
    expect(isValidStock(value)).toBe(false)
  })
})

describe('isNonEmptyString', () => {
  it.each(['Batman', '0', ' Comic Vault ', 'Cómics'])('accepts non-empty string %s', (value) => {
    expect(isNonEmptyString(value)).toBe(true)
  })

  it.each(['', ' ', '\t', '\n', null, undefined, 0, true, {}, []].map((value) => [value]))(
    'rejects invalid string %s',
    (value) => {
      expect(isNonEmptyString(value)).toBe(false)
    },
  )
})
