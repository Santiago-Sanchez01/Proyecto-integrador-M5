import type { CartItem } from '../types/cart.types'
import type { CheckoutTotals, ShippingMethod } from '../types/checkout.types'

import { calculateCartSummary } from './cart.utils'
import { sumMoneyAmounts } from './money.utils'

export const SHIPPING_RATES = { standard: 599_000, express: 999_000 } as const
export const FREE_SHIPPING_MINIMUM = 15_000_000

export function checkoutShipping(subtotalInCents: number, method: ShippingMethod) {
  return method === 'standard' && subtotalInCents >= FREE_SHIPPING_MINIMUM
    ? 0
    : SHIPPING_RATES[method]
}

export function calculateCheckoutTotals(
  items: readonly CartItem[],
  shippingInCents: number,
): CheckoutTotals {
  const { subtotalInCents, currency } = calculateCartSummary(items)

  const totalInCents = sumMoneyAmounts([subtotalInCents, shippingInCents])

  return {
    subtotalInCents,
    shippingInCents,
    totalInCents,
    currency,
  }
}
