import { listHomeShelf } from '../../services/product.service'
import { catalogUrl } from '../../utils/catalog-query'
import { createRequestCache, useRequest } from '../../hooks/useRequest'
import { Button, ButtonLink } from '../../components/ui/Controls'
import { Container, Feedback, SectionHeading, SkeletonGrid } from '../../components/ui/Layout'
import { HomeSpotlight, HomeUniverses } from '../../components/store/HomeEditorial'
import ProductGrid from '../../components/store/ProductGrid'
import { HomeCategories, HomeHero } from '../../components/store/HomeVisuals'

const shelfCache = createRequestCache<Awaited<ReturnType<typeof listHomeShelf>>>()
const loadShelf = (key: string) =>
  shelfCache(key, () => listHomeShelf(key === 'recent' ? 'recent' : 'featured'))

function Shelf({ variant, title }: { variant: 'recent' | 'featured'; title: string }) {
  const { state, retry } = useRequest(variant, loadShelf)
  const link = variant === 'recent' ? '/shop' : catalogUrl({ featured: '1' })
  return (
    <section aria-label={title} className="border-t border-vault-border py-12 sm:py-16">
      <Container>
        <SectionHeading
          title={title}
          action={
            <ButtonLink variant="ghost" to={link}>
              Ver catálogo
            </ButtonLink>
          }
        />
        {state.status === 'loading' && <SkeletonGrid />}
        {state.status === 'error' && (
          <Feedback kind="error" title="No pudimos cargar esta selección">
            <Button variant="secondary" onClick={retry}>
              Reintentar
            </Button>
          </Feedback>
        )}
        {state.status === 'ready' &&
          (state.data.length ? (
            <ProductGrid products={state.data} />
          ) : (
            <Feedback kind="empty" title="Todavía no hay productos en esta selección" />
          ))}
      </Container>
    </section>
  )
}

export default function HomePage() {
  return (
    <>
      <HomeHero />
      <HomeCategories />
      <Shelf variant="recent" title="Nuevos ingresos" />
      <HomeUniverses />
      <Shelf variant="featured" title="Productos destacados" />
      <HomeSpotlight />
    </>
  )
}
