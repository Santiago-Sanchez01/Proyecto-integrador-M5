import type { CheckoutTotals, OrderItem, ShippingDetails, PaymentDetails } from '../../types'
import { PAYMENT_METHOD_LABELS, SHIPPING_METHOD_LABELS } from '../../constants/checkout'
import { formatPrice } from '../../utils/money.utils'
import { ProductImage } from './ProductImage'

export default function OrderSummary({
  items,
  totals,
  shipping,
  payment,
  estimate = false,
}: {
  items: Pick<
    OrderItem,
    'productId' | 'name' | 'image' | 'quantity' | 'unitPriceInCents' | 'subtotalInCents'
  >[]
  totals: CheckoutTotals
  shipping: ShippingDetails
  payment: PaymentDetails
  estimate?: boolean
}) {
  const { address: a } = shipping
  return (
    <div className="space-y-4">
      <ul className="divide-y divide-vault-border">
        {items.map((item) => (
          <li key={item.productId} className="flex flex-wrap items-center gap-3 py-3">
            <ProductImage
              url={item.image?.url}
              alt={item.name}
              className="h-16 w-12 shrink-0 rounded object-contain"
            />
            <div className="min-w-0 flex-1">
              <p className="break-words">{item.name}</p>
              <p className="text-sm text-vault-secondary">
                {item.quantity} × {formatPrice(item.unitPriceInCents)}
              </p>
            </div>
            <strong>{formatPrice(item.subtotalInCents)}</strong>
          </li>
        ))}
      </ul>
      <section className="space-y-1 break-words text-sm text-vault-secondary">
        <h2 className="text-xl text-vault-text">Entrega</h2>
        <p>
          {a.recipientName} · {a.phone}
        </p>
        <p>
          {a.street} {a.streetNumber}
          {a.apartment && ' · ' + a.apartment}
        </p>
        <p>
          {a.city}, {a.province}, {a.postalCode}, Argentina
        </p>
        {a.additionalInfo && <p>{a.additionalInfo}</p>}
        <p>
          {SHIPPING_METHOD_LABELS[shipping.method]} · {PAYMENT_METHOD_LABELS[payment.method]}{' '}
          (simulado)
        </p>
      </section>
      <dl className="space-y-2 border-y border-vault-border py-4">
        <div className="flex justify-between">
          <dt>Subtotal</dt>
          <dd>{formatPrice(totals.subtotalInCents)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Envío</dt>
          <dd>{formatPrice(totals.shippingInCents)}</dd>
        </div>
        <div className="flex justify-between font-bold">
          <dt>{estimate ? 'Total estimado' : 'Total'}</dt>
          <dd>{formatPrice(totals.totalInCents)}</dd>
        </div>
      </dl>
    </div>
  )
}
