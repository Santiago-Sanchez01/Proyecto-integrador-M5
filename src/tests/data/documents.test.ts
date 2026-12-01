import { describe, expect, it } from 'vitest'
import { Timestamp } from 'firebase/firestore'
import { createSeedCatalog } from '../../data/catalog'
import {
  cleanDocument,
  InvalidDocumentError,
  productDocument,
  readCart,
  readOrder,
  readProduct,
  readUser,
} from '../../data/documents'
import type { OrderDocument } from '../../data/documents'
import { createMockProduct } from '../fixtures/product.fixture'
import { createCartItem } from '../../utils/cart.utils'

const now = Timestamp.fromMillis(Date.UTC(2026, 0, 1))
const dates = { createdAt: now, updatedAt: now }

function order(): OrderDocument {
  return {
    ...dates,
    checkoutId: 'checkout',
    userId: 'alice',
    customer: { userId: 'alice', displayName: 'Alice', email: 'alice@example.com' },
    items: [
      {
        productId: 'comic',
        name: 'Batman',
        category: 'comics',
        image: null,
        unitPriceInCents: 100,
        quantity: 2,
        currency: 'ARS',
        subtotalInCents: 200,
      },
    ],
    shipping: {
      method: 'standard',
      address: {
        recipientName: 'Alice',
        phone: '1111111111',
        street: 'Corrientes',
        streetNumber: '100',
        city: 'CABA',
        province: 'Ciudad Autónoma de Buenos Aires',
        postalCode: '1000',
        country: 'AR',
      },
    },
    payment: { method: 'mercado-pago', simulated: true },
    status: 'pending',
    statusHistory: [{ status: 'pending', changedAt: now, changedBy: 'alice' }],
    currency: 'ARS',
    subtotalInCents: 200,
    shippingInCents: 50,
    totalInCents: 250,
  }
}

describe('Firestore documents', () => {
  it('round-trips every catalog variant with authoritative document IDs and timestamp conversions', () => {
    const catalog = createSeedCatalog()
    expect(catalog).toEqual(createSeedCatalog())
    expect(new Set(catalog.map(({ id }) => id)).size).toBe(30)
    expect(catalog.filter(({ category }) => category === 'comics')).toHaveLength(15)
    expect(catalog.filter(({ category }) => category === 'collectibles')).toHaveLength(10)
    expect(catalog.filter(({ category }) => category === 'merchandising')).toHaveLength(5)
    for (const product of catalog) {
      const stored = productDocument(product)
      expect(stored.createdAt).toBeInstanceOf(Timestamp)
      expect(stored).not.toHaveProperty('id')
      expect(readProduct(product.id, stored)).toEqual(product)
      expect(product.images[0]?.url).toBe('/images/catalog-placeholder.svg')
    }
  })

  it('recomputes the normalized name and strips undefined optionals recursively', () => {
    const product = createMockProduct({
      name: '  El ÚLTIMO cómic  ',
      images: [{ url: '/placeholder.svg', alt: 'Provisoria', storageKey: undefined }],
    })
    expect(productDocument(product)).toMatchObject({
      nameNormalized: 'el ultimo comic',
      images: [{ url: '/placeholder.svg', alt: 'Provisoria' }],
    })
    expect(productDocument(product).images[0]).not.toHaveProperty('storageKey')
    expect(cleanDocument({ nested: [{ value: 1, omitted: undefined }], stamp: now })).toEqual({
      nested: [{ value: 1 }],
      stamp: now,
    })
  })

  it.each([
    { stock: -1 },
    { priceInCents: 0.1 },
    { subcategory: 'statues' },
    { createdAt: new Date() },
    { nameNormalized: 'incorrect' },
    { images: [{ url: 'data:test', alt: 'invalid' }] },
    { characterIds: [3] },
    { specifications: { publisher: 'Publisher' } },
  ])('rejects invalid product fields %o', (fields) => {
    expect(() =>
      readProduct('valid', { ...productDocument(createMockProduct()), ...fields }),
    ).toThrow(InvalidDocumentError)
  })

  it('validates profiles and takes the UID from the path', () => {
    const profile = {
      ...dates,
      displayName: 'Alice',
      email: 'alice@example.com',
      photoURL: null,
      role: 'customer',
    }
    expect(readUser('alice', { ...profile, uid: 'different' })).toMatchObject({
      uid: 'alice',
      updatedAt: now.toDate(),
    })
    expect(() => readUser('alice', { ...profile, role: 'operator' })).toThrow(InvalidDocumentError)
  })

  it('checks cart identity, unique items, and timestamp shape', () => {
    const item = createCartItem(createMockProduct())
    const document = { userId: 'alice', items: [item], updatedAt: now }
    expect(readCart('alice', document)).toEqual({ ...document, updatedAt: now.toDate() })
    expect(() => readCart('bob', document)).toThrow(InvalidDocumentError)
    expect(() => readCart('alice', { ...document, items: [item, item] })).toThrow(
      InvalidDocumentError,
    )
    expect(() => readCart('alice', { ...document, updatedAt: now.toDate().toISOString() })).toThrow(
      InvalidDocumentError,
    )
  })

  it('validates historical money, ownership and permitted status transitions', () => {
    const document = order()
    const processing = { status: 'processing', changedAt: now, changedBy: 'admin' } as const
    const completed = { ...processing, status: 'completed' } as const
    expect(
      readOrder('order-id', {
        ...document,
        status: 'completed',
        statusHistory: [...document.statusHistory, processing, completed],
      }),
    ).toMatchObject({
      id: 'order-id',
      totalInCents: 250,
      status: 'completed',
      statusHistory: [
        { status: 'pending', changedAt: now.toDate() },
        { status: 'processing', changedAt: now.toDate() },
        { status: 'completed', changedAt: now.toDate() },
      ],
    })
    expect(() => readOrder('order-id', { ...document, totalInCents: 249 })).toThrow(
      InvalidDocumentError,
    )
    expect(() =>
      readOrder('order-id', { ...document, customer: { ...document.customer, userId: 'bob' } }),
    ).toThrow(InvalidDocumentError)
    expect(() =>
      readOrder('order-id', {
        ...document,
        status: 'completed',
        statusHistory: [...document.statusHistory, completed],
      }),
    ).toThrow(InvalidDocumentError)
  })
})
