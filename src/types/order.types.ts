import type { ORDER_STATUSES } from '../constants/orders.js'

import type { BaseEntity, Currency, EntityId, ProductImage } from './common.types.js'

import type { ProductCategory } from './product.types.js'

import type { CheckoutTotals, PaymentDetails, ShippingDetails } from './checkout.types.js'

export type OrderStatus = (typeof ORDER_STATUSES)[keyof typeof ORDER_STATUSES]

export interface OrderItem {
  productId: EntityId
  name: string
  category: ProductCategory
  image: ProductImage | null
  unitPriceInCents: number
  currency: Currency
  quantity: number
  subtotalInCents: number
}

export interface OrderCustomer {
  userId: EntityId
  displayName: string
  email: string
}

export interface OrderStatusHistoryEntry {
  status: OrderStatus
  changedAt: Date
  changedBy: EntityId
  previousStatus?: OrderStatus
}

export interface Order extends BaseEntity, CheckoutTotals {
  checkoutId: EntityId
  userId: EntityId
  customer: OrderCustomer
  items: OrderItem[]
  shipping: ShippingDetails
  payment: PaymentDetails
  status: OrderStatus
  statusHistory: OrderStatusHistoryEntry[]
}

export interface UpdateOrderStatusInput {
  orderId: EntityId
  status: OrderStatus
}

export interface OrderFilters {
  status?: OrderStatus
  userId?: EntityId
}
