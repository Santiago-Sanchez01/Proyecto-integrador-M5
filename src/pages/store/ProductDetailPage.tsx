import { useRef, useState } from 'react'
import { useCart } from '../../contexts/cart-context'
import { MAX_CART_QUANTITY } from '../../constants/cart'
import { useParams } from 'react-router-dom'
import { ZoomIn } from 'lucide-react'
import { getProduct, listProducts } from '../../services/product.service'
import { CATEGORY_LABELS, PRODUCT_CATEGORIES } from '../../constants/categories'
import { formatPrice } from '../../utils/money.utils'
import { catalogUrl } from '../../utils/catalog-query'
import { createRequestCache, useRequest } from '../../hooks/useRequest'
import { DataServiceError } from '../../data/firestore'
import type { Product, ProductCategory } from '../../types'
import { Button, ButtonLink, Select } from '../../components/ui/Controls'
import {
  Breadcrumbs,
  Container,
  Feedback,
  SectionHeading,
  SkeletonGrid,
} from '../../components/ui/Layout'
import ProductGrid from '../../components/store/ProductGrid'
import { PLACEHOLDER_IMAGE, ProductImage } from '../../components/store/ProductCard'

const productCache = createRequestCache<Product | null>()
const relatedCache = createRequestCache<Awaited<ReturnType<typeof listProducts>>>()
const requestProduct = (id: string) => productCache(id, () => getProduct(id))
const requestRelated = (key: string) =>
  relatedCache(key, () =>
    listProducts({
      by: 'category',
      category: Object.values(PRODUCT_CATEGORIES).find((value) => value === key) ?? 'comics',
    }),
  )

function specifications(product: Product): [string, unknown][] {
  switch (product.category) {
    case 'comics': {
      const spec = product.specifications
      return [
        ['Editorial', spec.publisher],
        ['Guion', spec.authors.join(', ')],
        ['Arte', spec.artists.join(', ')],
        ['Idioma', spec.language],
        ['Páginas', spec.pageCount],
        ['ISBN', spec.isbn],
        ['Año', spec.publicationYear],
      ]
    }
    case 'collectibles': {
      const spec = product.specifications
      return [
        ['Fabricante', spec.manufacturer],
        ['Material', spec.material],
        ['Escala', spec.scale],
        ['Altura', spec.heightCm && spec.heightCm + ' cm'],
        ['Edición limitada', spec.limitedEdition ? 'Sí' : undefined],
        ['Tirada', spec.editionSize],
      ]
    }
    case 'merchandising': {
      const spec = product.specifications
      return [
        ['Material', spec.material],
        ['Talle', spec.size],
        ['Color', spec.color],
      ]
    }
  }
}

function Gallery({ product }: { product: Product }) {
  const [selected, setSelected] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const image = product.images[selected]
  const alt = image?.url === PLACEHOLDER_IMAGE ? product.name : image?.alt || product.name
  return (
    <div className="min-w-0 space-y-3">
      <button
        type="button"
        aria-label="Ampliar imagen del producto"
        onClick={() => dialog.current?.showModal()}
        className="relative block aspect-[5/6] w-full overflow-hidden rounded-lg border border-vault-border bg-black"
      >
        <ProductImage url={image?.url} alt={alt} className="h-full w-full object-contain" eager />
        <ZoomIn
          aria-hidden
          className="absolute bottom-4 right-4 rounded bg-vault-surface p-1"
          size={32}
        />
      </button>
      {product.images.length > 1 && (
        <div className="flex flex-wrap gap-2" aria-label="Miniaturas">
          {product.images.map((entry, index) => (
            <button
              type="button"
              key={index}
              aria-label={`Imagen ${index + 1}`}
              aria-pressed={selected === index}
              onClick={() => setSelected(index)}
              className={`h-16 w-16 overflow-hidden rounded border ${selected === index ? 'border-vault-gold' : 'border-vault-border'}`}
            >
              <ProductImage url={entry.url} alt="" className="h-full w-full object-contain" />
            </button>
          ))}
        </div>
      )}
      <dialog
        ref={dialog}
        aria-label="Imagen ampliada"
        className="max-h-[95dvh] max-w-[95vw] rounded-lg border border-vault-border bg-vault-surface p-4 text-vault-text backdrop:bg-black/80"
      >
        <form method="dialog" className="mb-3 text-right">
          <Button type="submit" variant="secondary">
            Cerrar
          </Button>
        </form>
        <ProductImage
          url={image?.url}
          alt={alt}
          className="mx-auto max-h-[75dvh] object-contain"
          eager
        />
      </dialog>
    </div>
  )
}

function Related({ category, productId }: { category: ProductCategory; productId: string }) {
  const { state } = useRequest(category, requestRelated)
  const products =
    state.status === 'ready'
      ? state.data.products.filter(({ id }) => id !== productId).slice(0, 4)
      : []
  return products.length ? (
    <section className="mt-16">
      <SectionHeading title="También te puede interesar" />
      <ProductGrid products={products} />
    </section>
  ) : null
}

function Details({ product }: { product: Product }) {
  const cart = useCart()
  const [requested, setRequested] = useState(1)
  const inCart = cart.items.find(({ productId }) => productId === product.id)?.quantity ?? 0
  const remaining = Math.max(0, Math.min(product.stock, MAX_CART_QUANTITY) - inCart)
  const quantity = Math.min(requested, Math.max(1, remaining))
  const specs = specifications(product).filter(([, value]) =>
    typeof value === 'string' ? value.length > 0 : typeof value === 'number',
  )
  return (
    <>
      <Breadcrumbs
        items={[
          { label: 'Catálogo', to: '/shop' },
          {
            label: CATEGORY_LABELS[product.category],
            to: catalogUrl({ category: product.category }),
          },
          { label: product.name },
        ]}
      />
      <div className="grid items-start gap-8 md:grid-cols-2 lg:gap-14">
        <Gallery product={product} />
        <div className="min-w-0 space-y-5">
          <p className="text-sm font-bold uppercase tracking-wider text-vault-gold">
            {CATEGORY_LABELS[product.category]} · {product.brand}
          </p>
          <h1 className="break-words text-5xl leading-none lg:text-7xl">{product.name}</h1>
          <p className="text-2xl font-semibold">
            {formatPrice(product.priceInCents)}{' '}
            <span className="text-sm text-vault-secondary">ARS</span>
          </p>
          <p className={product.stock ? 'text-vault-success' : 'text-vault-warning'}>
            {product.stock ? `Stock disponible: ${product.stock}` : 'Agotado'}
          </p>
          <p className="whitespace-pre-line break-words text-vault-secondary">
            {product.description}
          </p>
          {inCart > 0 && <p className="text-sm text-vault-secondary">En tu carrito: {inCart}</p>}
          {remaining > 0 && (
            <div className="max-w-40">
              <Select
                label="Cantidad"
                value={quantity}
                onChange={(event) => setRequested(Number(event.target.value))}
              >
                {Array.from({ length: remaining }, (_, index) => (
                  <option key={index} value={index + 1}>
                    {index + 1}
                  </option>
                ))}
              </Select>
            </div>
          )}
          {specs.length > 0 && (
            <section className="border-t border-vault-border pt-5">
              <h2 className="mb-2 text-3xl">Ficha técnica</h2>
              <dl className="divide-y divide-vault-border">
                {specs.map(([label, value]) => (
                  <div key={label} className="grid grid-cols-2 py-2">
                    <dt className="text-vault-secondary">{label}</dt>
                    <dd className="break-words">{String(value)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          <div className="sticky bottom-0 z-10 space-y-1 border-t border-vault-border bg-vault-background py-3 md:static">
            <Button
              disabled={!remaining || !cart.canEdit}
              className="w-full"
              onClick={() => cart.addItem(product, quantity)}
            >
              {product.stock
                ? remaining
                  ? 'Agregar al carrito'
                  : 'Stock en carrito'
                : 'Producto agotado'}
            </Button>
            <p className="text-center text-sm text-vault-secondary">
              Agregar al carrito no reserva stock.
            </p>
          </div>
        </div>
      </div>
      <Related category={product.category} productId={product.id} />
    </>
  )
}

export default function ProductDetailPage() {
  const { id = '' } = useParams()
  const { state, retry } = useRequest(id, requestProduct)
  const unavailable =
    state.status === 'ready'
      ? !state.data?.active
      : state.status === 'error' &&
        state.error instanceof DataServiceError &&
        ['permission-denied', 'invalid-id', 'not-found'].includes(state.error.code)
  return (
    <Container className="pb-16 pt-5">
      {state.status === 'loading' && (
        <SkeletonGrid count={2} label="Cargando detalle del producto" />
      )}
      {unavailable && (
        <>
          <Breadcrumbs items={[{ label: 'Catálogo', to: '/shop' }, { label: 'Producto' }]} />
          <Feedback kind="empty" title="Producto no disponible">
            <ButtonLink to="/shop" variant="secondary">
              Volver al catálogo
            </ButtonLink>
          </Feedback>
        </>
      )}
      {state.status === 'error' && !unavailable && (
        <Feedback kind="error" title="No pudimos cargar el producto">
          <Button variant="secondary" onClick={retry}>
            Reintentar
          </Button>
        </Feedback>
      )}
      {state.status === 'ready' && state.data?.active && <Details key={id} product={state.data} />}
    </Container>
  )
}
