import { lazy, Suspense, useState } from 'react'
import { Link } from 'react-router-dom'
import { CATEGORY_LABELS } from '../../constants/categories'
import { formatPrice } from '../../utils/money.utils'
import type { Product } from '../../types'
import { Badge } from '../ui/Controls'
import AddToCartButton from '../cart/AddToCartButton'
import { PLACEHOLDER_IMAGE, ProductImage } from './ProductImage'
import WishlistButton from './WishlistButton'
import { QUICK_VIEW_ENABLED } from '../../config/storefront'

const QuickView = QUICK_VIEW_ENABLED ? lazy(() => import('./QuickView')) : null

export default function ProductCard({ product }: { product: Product }) {
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null)
  return (
    <article className="relative min-w-0 overflow-hidden rounded-lg border border-vault-border bg-vault-surface transition-colors hover:border-vault-gold/60">
      <div className="relative aspect-[3/4] overflow-hidden bg-vault-elevated p-3">
        <ProductImage
          url={product.images[0]?.url}
          alt={
            product.images[0]?.url === PLACEHOLDER_IMAGE
              ? product.name
              : product.images[0]?.alt || product.name
          }
          className="h-full w-full object-contain"
        />
        <div className="absolute left-2 top-2 flex flex-wrap gap-1">
          {product.stock === 0 ? (
            <Badge>Agotado</Badge>
          ) : (
            product.featured && <Badge tone="gold">Destacado</Badge>
          )}
        </div>
        <WishlistButton
          id={product.id}
          name={product.name}
          className="absolute right-2 top-2 z-10"
        />
      </div>
      <div className="space-y-1.5 p-3 sm:p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-vault-gold">
          {CATEGORY_LABELS[product.category]}
        </p>
        <h3 className="break-words text-xl leading-tight sm:text-2xl">
          <Link
            to={'/products/' + encodeURIComponent(product.id)}
            className="after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-vault-gold"
          >
            {product.name}
          </Link>
        </h3>
        <p className="break-words text-sm text-vault-secondary">
          {product.category === 'comics' ? product.specifications.publisher : product.brand}
        </p>
        <p className="pt-1 font-semibold">{formatPrice(product.priceInCents)}</p>
        {product.stock > 0 && <p className="text-xs text-vault-secondary">Disponible</p>}
        <div className="relative z-10 grid gap-2">
          <AddToCartButton product={product} />
          {QUICK_VIEW_ENABLED && (
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={'Vista rápida: ' + product.name}
              className="min-h-11 rounded-md px-2 text-sm font-semibold text-vault-gold hover:bg-vault-background focus-visible:outline focus-visible:outline-2 focus-visible:outline-vault-gold"
              onClick={(event) => setTrigger(event.currentTarget)}
            >
              Vista rápida
            </button>
          )}
        </div>
      </div>
      {QuickView && trigger && (
        <Suspense
          fallback={
            <p role="status" className="sr-only">
              Abriendo vista rápida…
            </p>
          }
        >
          <QuickView productId={product.id} trigger={trigger} onDismiss={() => setTrigger(null)} />
        </Suspense>
      )}
    </article>
  )
}
