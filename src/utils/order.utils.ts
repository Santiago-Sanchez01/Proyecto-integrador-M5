import { ORDER_STATUS_TRANSITIONS } from '../constants/orders'
import type { OrderStatus } from '../types/order.types'

export function getAvailableOrderTransitions(status: OrderStatus): readonly OrderStatus[] {
  return ORDER_STATUS_TRANSITIONS[status]
}

export function canTransitionOrderStatus(
  currentStatus: OrderStatus,
  nextStatus: OrderStatus,
): boolean {
  return getAvailableOrderTransitions(currentStatus).includes(nextStatus)
}

export function isTerminalOrderStatus(status: OrderStatus): boolean {
  return getAvailableOrderTransitions(status).length === 0
}
