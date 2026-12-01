import { describe, expect, it } from 'vitest'

import {
  CHECKOUT_STEPS,
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
  SHIPPING_METHODS,
  SHIPPING_METHOD_LABELS,
  SHIPPING_COUNTRY,
  ARGENTINA_PROVINCES,
} from '../../constants/checkout'

describe('Checkout constants', () => {
  it('defines the checkout steps in the expected order', () => {
    expect(Object.values(CHECKOUT_STEPS)).toEqual(['shipping', 'payment', 'review'])
  })

  it('defines the supported payment methods', () => {
    expect(PAYMENT_METHODS).toEqual({
      CREDIT_CARD: 'credit-card',
      DEBIT_CARD: 'debit-card',
      MERCADO_PAGO: 'mercado-pago',
      BANK_TRANSFER: 'bank-transfer',
    })
  })

  it('defines Spanish labels for payment methods', () => {
    expect(PAYMENT_METHOD_LABELS).toEqual({
      'credit-card': 'Tarjeta de crédito',
      'debit-card': 'Tarjeta de débito',
      'mercado-pago': 'Mercado Pago',
      'bank-transfer': 'Transferencia bancaria',
    })
  })

  it('provides a label for every payment method', () => {
    expect(Object.keys(PAYMENT_METHOD_LABELS).sort()).toEqual(Object.values(PAYMENT_METHODS).sort())
  })

  it('defines the supported shipping methods', () => {
    expect(SHIPPING_METHODS).toEqual({
      STANDARD: 'standard',
      EXPRESS: 'express',
    })
  })

  it('defines Spanish labels for shipping methods', () => {
    expect(SHIPPING_METHOD_LABELS).toEqual({
      standard: 'Envío estándar',
      express: 'Envío express',
    })
  })

  it('provides a label for every shipping method', () => {
    expect(Object.keys(SHIPPING_METHOD_LABELS).sort()).toEqual(
      Object.values(SHIPPING_METHODS).sort(),
    )
  })

  it('restricts the shipping country to Argentina', () => {
    expect(SHIPPING_COUNTRY).toBe('AR')
  })

  it('includes all Argentine provinces and Buenos Aires City', () => {
    expect([...ARGENTINA_PROVINCES].sort()).toEqual(
      [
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
      ].sort(),
    )
  })

  it('defines 24 unique Argentine jurisdictions', () => {
    expect(ARGENTINA_PROVINCES).toHaveLength(24)
    expect(new Set(ARGENTINA_PROVINCES).size).toBe(24)
  })
})
