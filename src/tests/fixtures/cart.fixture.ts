import type { CartItem } from '../../types/cart.types'

export function createMockCartItem(overrides: Partial<CartItem> = {}): CartItem {
  return {
    productId: 'comic-001',
    name: 'Batman: El largo Halloween',
    category: 'comics',
    image: {
      url: 'https://example.com/batman.webp',
      alt: 'Batman: El largo Halloween',
    },
    unitPriceInCents: 4999000,
    currency: 'ARS',
    quantity: 1,
    stock: 10,
    ...overrides,
  }
}
