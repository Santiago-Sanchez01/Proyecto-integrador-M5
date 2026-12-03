import type { CheckoutRequest } from '../../utils/checkout-validation'

export function checkoutFixture(
  productId = 'fixture-product',
  quantity = 1,
  price = 1_500_000,
): CheckoutRequest {
  return {
    checkoutId: crypto.randomUUID(),
    items: [{ productId, quantity }],
    shipping: {
      method: 'standard',
      address: {
        recipientName: 'Persona de prueba',
        phone: '+54 11 4444 2222',
        street: 'Av. Corrientes',
        streetNumber: '1234',
        city: 'Buenos Aires',
        province: 'Ciudad Autónoma de Buenos Aires',
        postalCode: 'C1043',
        country: 'AR',
      },
    },
    payment: { method: 'mercado-pago', simulated: true },
    review: {
      prices: { [productId]: price },
      shippingInCents: price * quantity >= 15_000_000 ? 0 : 599_000,
    },
    cartRevision: null,
  }
}
