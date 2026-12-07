import { Link } from 'react-router-dom'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { useCart } from '../../contexts/cart-context'
import { formatPrice, calculateLineSubtotal } from '../../utils/money.utils'
import { MAX_CART_QUANTITY } from '../../constants/cart'
import { ProductImage } from '../store/ProductImage'
import { Button, ButtonLink } from '../ui/Controls'
import { Feedback, SkeletonGrid } from '../ui/Layout'

export default function CartContents({
  onExplore,
  onProduct,
}: {
  onExplore?: () => void
  onProduct?: () => void
}) {
  const cart = useCart()
  const locked = !cart.canEdit
  if (cart.syncStatus === 'loading') return <SkeletonGrid count={2} label="Cargando carrito" />
  return (
    <>
      {cart.error && (
        <div className="mb-4 rounded-md border border-vault-error/40 p-4" role="alert">
          <p className="mb-2">{cart.error}</p>
          <Button variant="secondary" onClick={cart.retry}>
            Reintentar
          </Button>
        </div>
      )}
      {cart.syncStatus === 'syncing' && (
        <p role="status" className="mb-3 text-sm text-vault-secondary">
          Guardando cambios…
        </p>
      )}
      {cart.items.length ? (
        <ul className="space-y-3">
          {cart.items.map((item) => (
            <li
              key={item.productId}
              className="rounded-lg border border-vault-border bg-vault-surface p-3 sm:p-4"
            >
              <div className="flex min-w-0 gap-3 sm:gap-4">
                <ProductImage
                  url={item.image?.url}
                  alt={item.name}
                  className="h-24 w-20 shrink-0 rounded bg-black object-contain"
                />
                <div className="min-w-0 flex-1">
                  <Link
                    onClick={onProduct}
                    className="inline-flex min-h-11 items-center break-words font-semibold hover:text-vault-gold"
                    to={'/products/' + encodeURIComponent(item.productId)}
                  >
                    {item.name}
                  </Link>
                  <p className="text-sm text-vault-secondary">
                    {formatPrice(item.unitPriceInCents)} por unidad
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    {formatPrice(calculateLineSubtotal(item.unitPriceInCents, item.quantity))}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  disabled={locked}
                  aria-label={'Eliminar ' + item.name}
                  onClick={() => cart.removeItem(item.productId)}
                  className="self-start !px-2"
                >
                  <Trash2 size={18} aria-hidden />
                </Button>
              </div>
              <div className="mt-3 flex items-center gap-1">
                <Button
                  variant="secondary"
                  disabled={locked}
                  aria-label={'Reducir cantidad de ' + item.name}
                  onClick={() => cart.updateQuantity(item.productId, item.quantity - 1)}
                >
                  <Minus size={16} aria-hidden />
                </Button>
                <span
                  aria-label={'Cantidad de ' + item.name}
                  className="min-w-9 text-center tabular-nums"
                >
                  {item.quantity}
                </span>
                <Button
                  variant="secondary"
                  disabled={locked || item.quantity >= Math.min(item.stock, MAX_CART_QUANTITY)}
                  aria-label={'Aumentar cantidad de ' + item.name}
                  onClick={() => cart.updateQuantity(item.productId, item.quantity + 1)}
                >
                  <Plus size={16} aria-hidden />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        !cart.error && (
          <Feedback kind="empty" title="Tu carrito está vacío">
            <p className="mb-3">Encontrá tu próxima historia en el catálogo.</p>
            {onExplore ? (
              <Button onClick={onExplore} variant="secondary">
                Continuar explorando
              </Button>
            ) : (
              <ButtonLink to="/shop" variant="secondary">
                Explorar catálogo
              </ButtonLink>
            )}
          </Feedback>
        )
      )}
    </>
  )
}
