import { describe, expect, it } from 'vitest'
import { parseAdminProduct } from '../../utils/admin-product-form'
import { completedAnalytics } from '../../utils/admin-analytics'
import type { Order } from '../../types'
import { checkoutFixture } from '../fixtures/checkout.fixture'
const form = (subcategory: string, price = '1200,52') => {
  const data = new FormData()
  for (const [key, value] of Object.entries({
    name: 'Cómic local',
    price,
    stock: '6',
    brand: 'Marca',
    franchise: 'Franquicia',
    description: 'Descripción local',
    subcategory,
    publisher: 'Editorial',
    language: 'Español',
    manufacturer: 'Fabricante',
    heightCm: '2.5',
    size: 'XL',
    active: 'on',
  }))
    data.set(key, value)
  return data
}
describe('admin product form', () => {
  it('preserves typed specifications for all categories and amounts in cents', () => {
    expect(parseAdminProduct(form('manga'), 'comics', [])).toMatchObject({
      category: 'comics',
      priceInCents: 120052,
      specifications: { publisher: 'Editorial' },
    })
    expect(parseAdminProduct(form('statues'), 'collectibles', [])).toMatchObject({
      category: 'collectibles',
      specifications: { heightCm: 2.5 },
    })
    expect(parseAdminProduct(form('apparel'), 'merchandising', [])).toMatchObject({
      category: 'merchandising',
      specifications: { size: 'XL' },
    })
  })
  it('rejects mixed subcategories, invalid amounts and impossible stock', () => {
    expect(() => parseAdminProduct(form('manga'), 'merchandising', [])).toThrow()
    expect(() => parseAdminProduct(form('manga', '-1'), 'comics', [])).toThrow()
    const negative = form('manga')
    negative.set('stock', '-1')
    expect(() => parseAdminProduct(negative, 'comics', [])).toThrow()
  })
})
it('aggregates simulated sales by Argentina date and omits cancelled and pending orders', () => {
  const { shipping, payment, checkoutId } = checkoutFixture()
  const dates = {
    createdAt: new Date('2026-12-01T02:30:00Z'),
    updatedAt: new Date('2026-12-01T02:30:00Z'),
  }
  const base: Order = {
    id: 'o',
    checkoutId,
    userId: 'buyer',
    customer: { userId: 'buyer', email: 'buyer@example.test', displayName: 'Buyer' },
    status: 'completed',
    ...dates,
    shipping,
    payment,
    currency: 'ARS',
    statusHistory: [],
    subtotalInCents: 1000,
    shippingInCents: 100,
    totalInCents: 1100,
    items: [
      {
        productId: 'p',
        name: 'Producto',
        category: 'comics',
        image: null,
        unitPriceInCents: 500,
        quantity: 2,
        subtotalInCents: 1000,
        currency: 'ARS',
      },
    ],
  }
  expect(
    completedAnalytics([base, { ...base, status: 'cancelled' }, { ...base, status: 'pending' }]),
  ).toEqual({ total: 1100, days: [['2026-11-30', 1100]], top: [{ name: 'Producto', quantity: 2 }] })
  expect(completedAnalytics([])).toEqual({ total: 0, days: [], top: [] })
})
