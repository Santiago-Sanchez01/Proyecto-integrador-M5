import { describe, expect, it } from 'vitest'

import { ORDER_STATUSES } from '../../constants/orders'

import type { OrderStatus } from '../../types/order.types'

import {
  getAvailableOrderTransitions,
  canTransitionOrderStatus,
  isTerminalOrderStatus,
} from '../../utils/order.utils'

describe('getAvailableOrderTransitions', () => {
  it('returns available transitions for pending orders', () => {
    expect(getAvailableOrderTransitions(ORDER_STATUSES.PENDING)).toEqual([
      ORDER_STATUSES.PROCESSING,
      ORDER_STATUSES.CANCELLED,
    ])
  })

  it('returns available transitions for processing orders', () => {
    expect(getAvailableOrderTransitions(ORDER_STATUSES.PROCESSING)).toEqual([
      ORDER_STATUSES.COMPLETED,
      ORDER_STATUSES.CANCELLED,
    ])
  })

  it('returns no transitions for completed orders', () => {
    expect(getAvailableOrderTransitions(ORDER_STATUSES.COMPLETED)).toEqual([])
  })

  it('returns no transitions for cancelled orders', () => {
    expect(getAvailableOrderTransitions(ORDER_STATUSES.CANCELLED)).toEqual([])
  })
})

describe('canTransitionOrderStatus', () => {
  const transitionCases: [OrderStatus, OrderStatus, boolean][] = [
    ['pending', 'pending', false],
    ['pending', 'processing', true],
    ['pending', 'completed', false],
    ['pending', 'cancelled', true],

    ['processing', 'pending', false],
    ['processing', 'processing', false],
    ['processing', 'completed', true],
    ['processing', 'cancelled', true],

    ['completed', 'pending', false],
    ['completed', 'processing', false],
    ['completed', 'completed', false],
    ['completed', 'cancelled', false],

    ['cancelled', 'pending', false],
    ['cancelled', 'processing', false],
    ['cancelled', 'completed', false],
    ['cancelled', 'cancelled', false],
  ]

  it.each(transitionCases)(
    'transition from %s to %s should return %s',
    (currentStatus, nextStatus, expected) => {
      expect(canTransitionOrderStatus(currentStatus, nextStatus)).toBe(expected)
    },
  )
})

describe('isTerminalOrderStatus', () => {
  it('returns false for pending orders', () => {
    expect(isTerminalOrderStatus(ORDER_STATUSES.PENDING)).toBe(false)
  })

  it('returns false for processing orders', () => {
    expect(isTerminalOrderStatus(ORDER_STATUSES.PROCESSING)).toBe(false)
  })

  it('returns true for completed orders', () => {
    expect(isTerminalOrderStatus(ORDER_STATUSES.COMPLETED)).toBe(true)
  })

  it('returns true for cancelled orders', () => {
    expect(isTerminalOrderStatus(ORDER_STATUSES.CANCELLED)).toBe(true)
  })
})
