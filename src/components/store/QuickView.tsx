import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Product } from '../../types'
import { CATEGORY_LABELS } from '../../constants/categories'
import { useWishlist } from '../../contexts/wishlist-context'
import { useProductQuantity } from '../../hooks/useProductQuantity'
import { useRequest } from '../../hooks/useRequest'
import { getActiveProductsByIds } from '../../services/product.service'
import { formatPrice } from '../../utils/money.utils'
import { Button } from '../ui/Controls'
import { Feedback } from '../ui/Layout'
import ProductQuantity from './ProductQuantity'
import WishlistButton from './WishlistButton'
import { PLACEHOLDER_IMAGE, ProductImage } from './ProductImage'

const load = (id: string) => getActiveProductsByIds([id]).then(([product]) => product)

function QuickProduct({ product, dismiss }: { product: Product; dismiss: () => void }) {
  const { cart, quantity, remaining, setRequested } = useProductQuantity(product)
  const wishlist = useWishlist()
  const image = product.images[0]
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <div className="aspect-[3/4] overflow-hidden rounded bg-vault-elevated p-3">
        <ProductImage
          eager
          url={image?.url}
          alt={image?.url === PLACEHOLDER_IMAGE ? product.name : image?.alt || product.name}
          className="h-full w-full object-contain"
        />
      </div>
      <div className="min-w-0 space-y-4">
        <p className="text-sm font-semibold text-vault-gold">
          {CATEGORY_LABELS[product.category]} · {product.brand}
        </p>
        <h3 className="break-words text-4xl leading-tight">{product.name}</h3>
        <p className="text-xl font-semibold">{formatPrice(product.priceInCents)}</p>
        <p className="text-sm text-vault-secondary">
          {product.stock ? `Stock disponible: ${product.stock}` : 'Producto agotado'}
        </p>
        <p className="whitespace-pre-line break-words text-sm text-vault-secondary">
          {product.description}
        </p>
        <ProductQuantity quantity={quantity} remaining={remaining} onChange={setRequested} />
        <div className="flex flex-wrap items-center gap-2">
          <Button
            disabled={!remaining || !cart.canEdit}
            onClick={() => cart.addItem(product, quantity)}
          >
            {product.stock ? 'Agregar al carrito' : 'Agotado'}
          </Button>
          <WishlistButton id={product.id} name={product.name} />
        </div>
        <Link
          to={'/products/' + encodeURIComponent(product.id)}
          onClick={dismiss}
          className="inline-flex min-h-11 items-center text-vault-gold underline"
        >
          Ver ficha completa
        </Link>
        <p role="status" className="text-sm text-vault-gold">
          {wishlist.notice}
        </p>
        <p role="status" className="text-sm text-vault-gold">
          {cart.notice}
        </p>
        {wishlist.error && (
          <p role="alert" className="text-sm text-vault-warning">
            {wishlist.error}
          </p>
        )}
      </div>
    </div>
  )
}

export default function QuickView({
  productId,
  onDismiss,
  trigger,
}: {
  productId: string
  onDismiss: () => void
  trigger: HTMLElement | null
}) {
  const panel = useRef<HTMLDialogElement>(null)
  const close = useRef<HTMLButtonElement>(null)
  const title = useId()
  const { state, retry } = useRequest(productId, load)
  useEffect(() => {
    const dialog = panel.current
    if (!dialog) return
    const overflow = document.body.style.overflow
    dialog.showModal()
    close.current?.focus()
    document.body.style.overflow = 'hidden'
    return () => {
      if (dialog.open) dialog.close()
      document.body.style.overflow = overflow
      if (trigger?.isConnected) trigger.focus()
    }
  }, [trigger])
  return (
    <dialog
      ref={panel}
      aria-labelledby={title}
      onCancel={(event) => {
        event.preventDefault()
        onDismiss()
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-lg border border-vault-border bg-vault-surface p-5 text-vault-text backdrop:bg-black/70"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 id={title} className="text-3xl">
          Vista rápida
        </h2>
        <button
          ref={close}
          type="button"
          onClick={onDismiss}
          aria-label="Cerrar vista rápida"
          className="grid size-11 place-items-center rounded-md border border-vault-border hover:text-vault-gold"
        >
          <X aria-hidden />
        </button>
      </div>
      {state.status === 'loading' && <p role="status">Cargando producto…</p>}
      {state.status === 'error' && (
        <Feedback kind="error" title="No pudimos cargar el producto">
          <Button variant="secondary" onClick={retry}>
            Reintentar
          </Button>
        </Feedback>
      )}
      {state.status === 'ready' &&
        (state.data ? (
          <QuickProduct product={state.data} dismiss={onDismiss} />
        ) : (
          <Feedback kind="empty" title="Producto no disponible" />
        ))}
    </dialog>
  )
}
