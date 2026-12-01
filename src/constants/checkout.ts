export const CHECKOUT_STEPS = {
  SHIPPING: 'shipping',
  PAYMENT: 'payment',
  REVIEW: 'review',
} as const

export const PAYMENT_METHODS = {
  CREDIT_CARD: 'credit-card',
  DEBIT_CARD: 'debit-card',
  MERCADO_PAGO: 'mercado-pago',
  BANK_TRANSFER: 'bank-transfer',
} as const

export const PAYMENT_METHOD_LABELS = {
  [PAYMENT_METHODS.CREDIT_CARD]: 'Tarjeta de crédito',
  [PAYMENT_METHODS.DEBIT_CARD]: 'Tarjeta de débito',
  [PAYMENT_METHODS.MERCADO_PAGO]: 'Mercado Pago',
  [PAYMENT_METHODS.BANK_TRANSFER]: 'Transferencia bancaria',
} as const

export const SHIPPING_METHODS = {
  STANDARD: 'standard',
  EXPRESS: 'express',
} as const

export const SHIPPING_METHOD_LABELS = {
  [SHIPPING_METHODS.STANDARD]: 'Envío estándar',
  [SHIPPING_METHODS.EXPRESS]: 'Envío express',
} as const

export const SHIPPING_COUNTRY = 'AR' as const

export const ARGENTINA_PROVINCES = [
  'Buenos Aires',
  'Ciudad Autónoma de Buenos Aires',
  'Catamarca',
  'Chaco',
  'Chubut',
  'Córdoba',
  'Corrientes',
  'Entre Ríos',
  'Formosa',
  'Jujuy',
  'La Pampa',
  'La Rioja',
  'Mendoza',
  'Misiones',
  'Neuquén',
  'Río Negro',
  'Salta',
  'San Juan',
  'San Luis',
  'Santa Cruz',
  'Santa Fe',
  'Santiago del Estero',
  'Tierra del Fuego',
  'Tucumán',
] as const
