import type {
  ARGENTINA_PROVINCES,
  CHECKOUT_STEPS,
  PAYMENT_METHODS,
  SHIPPING_COUNTRY,
  SHIPPING_METHODS,
} from '../constants/checkout.js'

import type { Currency, EntityId } from './common.types.js'

export type CheckoutStep = (typeof CHECKOUT_STEPS)[keyof typeof CHECKOUT_STEPS]

export type PaymentMethod = (typeof PAYMENT_METHODS)[keyof typeof PAYMENT_METHODS]

export type ShippingMethod = (typeof SHIPPING_METHODS)[keyof typeof SHIPPING_METHODS]

export type ArgentinaProvince = (typeof ARGENTINA_PROVINCES)[number]

export interface ShippingAddress {
  recipientName: string
  phone: string
  street: string
  streetNumber: string
  apartment?: string
  city: string
  province: ArgentinaProvince
  postalCode: string
  country: typeof SHIPPING_COUNTRY
  additionalInfo?: string
}

export interface ShippingDetails {
  address: ShippingAddress
  method: ShippingMethod
}

export interface PaymentDetails {
  method: PaymentMethod
  simulated: true
}

export interface CheckoutTotals {
  subtotalInCents: number
  shippingInCents: number
  totalInCents: number
  currency: Currency
}

export interface CheckoutState {
  step: CheckoutStep
  shipping: ShippingDetails | null
  payment: PaymentDetails | null
}

export interface CheckoutItemInput {
  productId: EntityId
  quantity: number
}

export interface CreateOrderInput {
  checkoutId: EntityId
  items: CheckoutItemInput[]
  shipping: ShippingDetails
  payment: PaymentDetails
}

export type CheckoutSubmissionState =
  | {
      status: 'idle'
    }
  | {
      status: 'submitting'
    }
  | {
      status: 'success'
      orderId: EntityId
    }
  | {
      status: 'error'
      error: string
    }
