import { Link } from 'react-router-dom'
import { CATEGORY_LABELS } from '../../constants/categories'
import { formatPrice } from '../../utils/money.utils'
import type { Product } from '../../types'
import { Badge } from '../ui/Controls'
import AddToCartButton from '../cart/AddToCartButton'

export const PLACEHOLDER_IMAGE = '/images/catalog-placeholder.svg'

export function ProductImage({
  url,
  alt,
  className = '',
  eager = false,
}: {
  url?: string
  alt: string
  className?: string
  eager?: boolean
}) {
  return (
    <img
      src={url || PLACEHOLDER_IMAGE}
      alt={url && url !== PLACEHOLDER_IMAGE ? alt : 'Imagen provisoria de ' + alt}
      className={className}
      loading={eager ? 'eager' : 'lazy'}
      onError={(event) => {
        if (event.currentTarget.getAttribute('src') !== PLACEHOLDER_IMAGE) {
          event.currentTarget.src = PLACEHOLDER_IMAGE
          event.currentTarget.alt = 'Imagen provisoria de ' + alt
        }
      }}
    />
  )
}

export default function ProductCard({ product }: { product: Product }) {
  return (
    <article className="group relative min-w-0 overflow-hidden rounded-lg border border-vault-border bg-vault-surface transition-colors hover:border-vault-gold/60">
      <div className="relative aspect-[4/5] overflow-hidden bg-black">
        <ProductImage
          url={product.images[0]?.url}
          alt={
            product.images[0]?.url === PLACEHOLDER_IMAGE
              ? product.name
              : product.images[0]?.alt || product.name
          }
          className="h-full w-full object-contain motion-safe:transition-transform motion-safe:group-hover:scale-105"
        />
        <div className="absolute left-2 top-2 flex flex-wrap gap-1">
          {product.stock === 0 ? (
            <Badge>Agotado</Badge>
          ) : (
            product.featured && <Badge tone="gold">Destacado</Badge>
          )}
        </div>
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
        <div className="relative z-10">
          <AddToCartButton product={product} />
        </div>
      </div>
    </article>
  )
}
