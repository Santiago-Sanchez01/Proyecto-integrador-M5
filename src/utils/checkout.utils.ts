import type { CartItem } from '../types/cart.types'
import type { CheckoutTotals } from '../types/checkout.types'

import { calculateCartSummary } from './cart.utils'
import { sumMoneyAmounts } from './money.utils'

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
