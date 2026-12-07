import { Button, ButtonLink } from '../../components/ui/Controls'
import { Container, Feedback, SkeletonGrid } from '../../components/ui/Layout'
import ProductGrid from '../../components/store/ProductGrid'
import { useWishlist } from '../../contexts/wishlist-context'
import { createRequestCache, useRequest } from '../../hooks/useRequest'
import { getActiveProductsByIds } from '../../services/product.service'
import type { Product } from '../../types'

const cache = createRequestCache<Product[]>()
const load = (key: string) =>
  key ? cache(key, () => getActiveProductsByIds(key.split(','))) : Promise.resolve([])

export default function WishlistPage() {
  const wishlist = useWishlist()
  const { state, retry } = useRequest(wishlist.ids.join(','), load)
  const found = state.status === 'ready' ? new Set(state.data.map(({ id }) => id)) : new Set()
  const missing = state.status === 'ready' ? wishlist.ids.filter((id) => !found.has(id)) : []
  return (
    <Container className="space-y-6 py-10">
      <h1 className="text-5xl tracking-wide sm:text-6xl">Mi Bóveda</h1>
      {wishlist.error && (
        <Feedback kind="error" title={wishlist.error}>
          <Button variant="secondary" onClick={wishlist.retry}>
            Reintentar sincronización
          </Button>
        </Feedback>
      )}
      {(wishlist.loading || state.status === 'loading') && (
        <SkeletonGrid count={4} label="Cargando tus favoritos" />
      )}
      {!wishlist.loading && state.status === 'error' && (
        <Feedback kind="error" title="No pudimos cargar tus productos guardados">
          <Button variant="secondary" onClick={retry}>
            Reintentar
          </Button>
        </Feedback>
      )}
      {!wishlist.loading && !wishlist.error && !wishlist.ids.length && state.status === 'ready' && (
        <Feedback kind="empty" title="Tu bóveda todavía está vacía">
          <ButtonLink to="/shop">Explorar catálogo</ButtonLink>
        </Feedback>
      )}
      {!wishlist.loading && state.status === 'ready' && !!state.data.length && (
        <ProductGrid products={state.data} />
      )}
      {!!missing.length && (
        <section
          className="rounded-lg border border-vault-border bg-vault-surface p-4"
          aria-label="Productos guardados no disponibles"
        >
          <h2 className="text-2xl">Productos no disponibles</h2>
          <ul className="divide-y divide-vault-border">
            {missing.map((id) => (
              <li key={id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="break-all text-sm text-vault-secondary">{id}</span>
                <Button
                  variant="ghost"
                  disabled={wishlist.busy}
                  onClick={() => wishlist.toggle(id)}
                >
                  Quitar de Mi Bóveda
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Container>
  )
}
