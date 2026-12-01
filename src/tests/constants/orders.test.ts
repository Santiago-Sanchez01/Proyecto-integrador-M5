import { describe, expect, it } from 'vitest'

import {
  ORDER_STATUSES,
  DEFAULT_ORDER_STATUS,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TRANSITIONS,
} from '../../constants/orders'

describe('Order constants', () => {
  it('defines the supported order statuses', () => {
    expect(ORDER_STATUSES).toEqual({
      PENDING: 'pending',
      PROCESSING: 'processing',
      COMPLETED: 'completed',
      CANCELLED: 'cancelled',
    })
  })

  it('defines pending as the initial order status', () => {
    expect(DEFAULT_ORDER_STATUS).toBe('pending')
  })

  it('defines Spanish labels for order statuses', () => {
    expect(ORDER_STATUS_LABELS).toEqual({
      pending: 'Pendiente',
      processing: 'En preparación',
      completed: 'Completada',
      cancelled: 'Cancelada',
    })
  })

  it('provides a label for every order status', () => {
    expect(Object.keys(ORDER_STATUS_LABELS).sort()).toEqual(Object.values(ORDER_STATUSES).sort())
  })

  it('defines the expected order status transitions', () => {
    expect(ORDER_STATUS_TRANSITIONS).toEqual({
      pending: ['processing', 'cancelled'],
      processing: ['completed', 'cancelled'],
      completed: [],
      cancelled: [],
    })
  })

  it('references only supported statuses in the transition map', () => {
    const statuses = Object.values(ORDER_STATUSES)

    expect(Object.keys(ORDER_STATUS_TRANSITIONS).sort()).toEqual([...statuses].sort())

    for (const transitions of Object.values(ORDER_STATUS_TRANSITIONS)) {
      for (const nextStatus of transitions) {
        expect(statuses).toContain(nextStatus)
      }
    }
  })
})
