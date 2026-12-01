import type { ComicProduct } from '../../types/product.types'

export function createMockProduct(overrides: Partial<ComicProduct> = {}): ComicProduct {
  return {
    id: 'comic-001',
    name: 'Batman: El largo Halloween',
    nameNormalized: 'batman: el largo halloween',
    description: 'Edición de prueba para Comic Vault.',
    priceInCents: 4999000,
    currency: 'ARS',
    stock: 10,
    images: [
      {
        url: 'https://example.com/batman.webp',
        alt: 'Batman: El largo Halloween',
        storageKey: 'products/comic-001/batman.webp',
      },
    ],
    franchise: 'DC Comics',
    brand: 'OVNI Press',
    characterIds: ['batman'],
    collectionIds: ['gotham-nights'],
    featured: true,
    active: true,
    category: 'comics',
    subcategory: 'trade-paperbacks',
    specifications: {
      publisher: 'OVNI Press',
      authors: ['Jeph Loeb'],
      artists: ['Tim Sale'],
      language: 'es',
      pageCount: 384,
    },
    createdAt: new Date('2026-01-01T12:00:00Z'),
    updatedAt: new Date('2026-01-01T12:00:00Z'),
    ...overrides,
  }
}
