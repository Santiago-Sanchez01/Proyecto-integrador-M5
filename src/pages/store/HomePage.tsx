import { BookOpen, Box, Layers, Shirt, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import vaultLogo from '../../assets/vault-logo.svg'
import { listProducts } from '../../services/product.service'
import { CATEGORY_LABELS } from '../../constants/categories'
import { catalogUrl } from '../../utils/catalog-query'
import { createRequestCache, useRequest } from '../../hooks/useRequest'
import { Button, ButtonLink } from '../../components/ui/Controls'
import { Container, Feedback, SectionHeading, SkeletonGrid } from '../../components/ui/Layout'
import ProductGrid from '../../components/store/ProductGrid'

const shelfCache = createRequestCache<Awaited<ReturnType<typeof listProducts>>>()
const loadShelf = (key: string) =>
  shelfCache(key, () => listProducts(key === 'recent' ? { by: 'recent' } : { by: 'featured' }))
const icons = { comics: BookOpen, collectibles: Box, merchandising: Shirt }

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
          (state.data.products.length ? (
            <ProductGrid products={state.data.products.slice(0, 4)} />
          ) : (
            <Feedback kind="empty" title="Todavía no hay productos en esta selección" />
          ))}
      </Container>
    </section>
  )
}

function BrowseLinks({ title, links }: { title: string; links: { label: string; to: string }[] }) {
  return (
    <div>
      <h3 className="mb-4 text-3xl">{title}</h3>
      <div className="flex flex-wrap gap-2">
        {links.map(({ label, to }) => (
          <ButtonLink key={to} variant="secondary" to={to}>
            {label}
          </ButtonLink>
        ))}
      </div>
    </div>
  )
}

export default function HomePage() {
  return (
    <>
      <section className="vault-hero relative isolate overflow-hidden border-b border-vault-border">
        <Container className="relative z-10 grid items-center gap-5 py-10 sm:py-16 md:min-h-[33rem] md:grid-cols-[1.1fr_.9fr] lg:min-h-[37rem]">
          <div>
            <p className="mb-5 flex items-center gap-3 text-xs font-bold uppercase tracking-[.27em] text-vault-gold">
              <span className="h-px w-7 bg-vault-gold" aria-hidden /> Cultura del coleccionismo
            </p>
            <h1 className="text-[clamp(4rem,10vw,10rem)] leading-[.79] tracking-wide">
              COMIC <span className="block text-vault-gold">VAULT</span>
            </h1>
            <p className="mt-7 text-xl font-semibold sm:text-2xl">
              Todos los universos. Una sola bóveda.
            </p>
            <p className="mt-3 max-w-lg text-vault-secondary">
              Explorá historias, piezas de colección y objetos de tus universos favoritos.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink size="large" to="/shop">
                Explorar catálogo
              </ButtonLink>
              <ButtonLink size="large" variant="secondary" to={catalogUrl({ featured: '1' })}>
                Ver destacados
              </ButtonLink>
            </div>
          </div>
          <div
            aria-hidden
            className="vault-hero-art relative mx-auto grid aspect-square w-full max-w-[17rem] place-items-center sm:max-w-[23rem] md:max-w-[30rem]"
          >
            <div className="absolute inset-[4%] rounded-full border border-vault-gold/25" />
            <div className="absolute inset-[12%] rounded-full border border-vault-gold/20" />
            <div className="absolute inset-[22%] rotate-45 border border-vault-gold/30" />
            <img
              src={vaultLogo}
              alt=""
              className="relative w-[44%] drop-shadow-[0_0_42px_#d4af3755]"
            />
          </div>
        </Container>
      </section>

      <section className="py-12 sm:py-16">
        <Container>
          <SectionHeading title="Elegí tu universo" eyebrow="Explorá por categoría" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Object.entries(CATEGORY_LABELS).map(([category, label], index) => {
              const Icon = Object.entries(icons).find(([key]) => key === category)?.[1] ?? BookOpen
              return (
                <Link
                  key={category}
                  to={catalogUrl({ category })}
                  className={`vault-category group relative flex min-h-40 flex-col justify-end overflow-hidden rounded-lg border border-vault-border p-5 hover:border-vault-gold ${index === 0 ? 'sm:col-span-2' : ''}`}
                >
                  <Icon
                    className="absolute right-5 top-5 size-20 -rotate-12 text-vault-gold/30 motion-safe:transition-transform motion-safe:group-hover:rotate-0"
                    aria-hidden
                  />
                  <h3 className="relative text-4xl tracking-wide">{label}</h3>
                </Link>
              )
            })}
          </div>
        </Container>
      </section>

      <Shelf variant="recent" title="Nuevos ingresos" />
      <Shelf variant="featured" title="Productos destacados" />

      <section className="border-y border-vault-border bg-vault-surface py-12 sm:py-16">
        <Container>
          <div className="vault-feature grid items-center gap-8 overflow-hidden rounded-lg border border-vault-gold/30 p-6 sm:p-10 md:grid-cols-[1fr_auto]">
            <div>
              <SectionHeading eyebrow="Colección temática" title="Universo DC" />
              <p className="mb-6 max-w-md text-vault-secondary">
                Recorré las historias y piezas de colección del universo DC.
              </p>
              <ButtonLink to={catalogUrl({ collection: 'dc' })}>Explorar DC</ButtonLink>
            </div>
            <Layers
              className="hidden size-40 text-vault-gold/50 md:block"
              strokeWidth={0.7}
              aria-hidden
            />
          </div>
        </Container>
      </section>
      <section className="py-12 sm:py-16">
        <Container>
          <SectionHeading title="Seguí tus historias favoritas" />
          <div className="grid gap-8 md:grid-cols-2">
            <BrowseLinks
              title="Personajes y universos"
              links={[
                { label: 'Batman', to: catalogUrl({ character: 'batman' }) },
                { label: 'Spider-Man', to: catalogUrl({ character: 'spider-man' }) },
                { label: 'Marvel', to: catalogUrl({ collection: 'marvel' }) },
                { label: 'Akira', to: catalogUrl({ collection: 'akira' }) },
              ]}
            />
            <BrowseLinks
              title="Editoriales"
              links={['Ovni Press', 'Panini', 'Ivrea', 'Planeta Cómic'].map((label) => ({
                label,
                to: catalogUrl({ publisher: label }),
              }))}
            />
          </div>
        </Container>
      </section>
      <section className="border-t border-vault-border bg-vault-surface py-12">
        <Container>
          <div className="flex flex-wrap items-center gap-5">
            <Sparkles className="size-12 text-vault-gold" aria-hidden />
            <div className="flex-1 basis-60">
              <h2 className="text-4xl">Selección del coleccionista</h2>
              <p className="mt-1 text-vault-secondary">
                Encontrá ediciones limitadas para sumar a tu colección.
              </p>
            </div>
            <ButtonLink
              variant="secondary"
              to={catalogUrl({ category: 'collectibles', subcategory: 'limited-editions' })}
            >
              Ver ediciones limitadas
            </ButtonLink>
          </div>
        </Container>
      </section>
    </>
  )
}
