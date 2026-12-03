import type { Order } from '../types'
export function completedAnalytics(orders: readonly Order[]) {
  const days = new Map<string, number>()
  const products = new Map<string, { name: string; quantity: number }>()
  let total = 0
  const date = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Argentina/Buenos_Aires',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  for (const order of orders) {
    if (order.status !== 'completed') continue
    total += order.totalInCents
    const day = date.format(order.createdAt)
    days.set(day, (days.get(day) ?? 0) + order.totalInCents)
    for (const line of order.items) {
      const previous = products.get(line.productId)
      products.set(line.productId, {
        name: line.name,
        quantity: (previous?.quantity ?? 0) + line.quantity,
      })
    }
  }
  return {
    total,
    days: [...days].sort(([a], [b]) => a.localeCompare(b)),
    top: [...products.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 5),
  }
}
