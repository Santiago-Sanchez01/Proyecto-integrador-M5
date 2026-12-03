import type { Currency } from '../types/common.types.js'
import { isValidMoneyAmount, isValidQuantity } from './validation.utils.js'

export function formatPrice(priceInCents: number, currency: Currency = 'ARS'): string {
  if (!isValidMoneyAmount(priceInCents)) {
    throw new RangeError('Invalid monetary amount')
  }

  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(priceInCents / 100)
}

export function calculateLineSubtotal(unitPriceInCents: number, quantity: number): number {
  if (!isValidMoneyAmount(unitPriceInCents)) {
    throw new RangeError('Invalid unit price')
  }

  if (!isValidQuantity(quantity)) {
    throw new RangeError('Invalid quantity')
  }

  const subtotal = unitPriceInCents * quantity

  if (!isValidMoneyAmount(subtotal)) {
    throw new RangeError('Invalid subtotal')
  }

  return subtotal
}

export function sumMoneyAmounts(amounts: readonly number[]): number {
  return amounts.reduce((total, amount) => {
    if (!isValidMoneyAmount(amount)) {
      throw new RangeError('Invalid monetary amount')
    }

    const result = total + amount

    if (!isValidMoneyAmount(result)) {
      throw new RangeError('Invalid monetary total')
    }

    return result
  }, 0)
}
