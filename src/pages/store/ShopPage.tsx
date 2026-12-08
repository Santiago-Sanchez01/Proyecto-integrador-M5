import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CATEGORY_LABELS, SUBCATEGORIES_BY_CATEGORY } from '../../constants/categories'
import { DEMON_SLAYER_COLLECTION } from '../../constants/collections'
import { subcategoryLabels } from '../../constants/catalog-labels'
import { useProducts } from '../../contexts/products-context'
import { Button, ButtonLink, Input, Select } from '../../components/ui/Controls'
import { Breadcrumbs, Container, Feedback, SkeletonGrid } from '../../components/ui/Layout'
import ProductGrid from '../../components/store/ProductGrid'

function CatalogSearch({
  initial,
  filterKey,
  search,
}: {
  initial: string
  filterKey: string
  search: (value: string) => void
}) {
  const [value, setValue] = useState(initial)
  const [previousInitial, setPreviousInitial] = useState(initial)
  if (previousInitial !== initial) {
    setPreviousInitial(initial)
    setValue(initial)
  }
  const timer = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => () => clearTimeout(timer.current), [filterKey])
  return (
    <form
      role="search"
      aria-label="Buscar en catálogo"
      onSubmit={(event) => {
        event.preventDefault()
        clearTimeout(timer.current)
        search(value)
      }}
    >
      <Input
        label="Buscar por nombre"
        value={value}
        type="search"
        maxLength={200}
        placeholder="Ej. Batman"
        hint="Escribí el comienzo del nombre."
        onChange={(event) => {
          const next = event.target.value
          setValue(next)
          clearTimeout(timer.current)
          timer.current = setTimeout(() => search(next), 300)
        }}
      />
    </form>
  )
}

export default function ShopPage() {
  const [params, setParams] = useSearchParams()
  const { filter, status, products, page, hasNext, next, previous, retry } = useProducts()
  const category = filter?.by === 'category' ? filter.category : ''
  const subcategory = filter?.by === 'category' ? (filter.subcategory ?? '') : ''
  const facet = filter && 'value' in filter && filter.by !== 'prefix' ? filter.value : null
  const demonSlayer = filter?.by === 'collection' && filter.value === DEMON_SLAYER_COLLECTION
  return (
    <Container className="pb-16 pt-5">
      <Breadcrumbs items={[{ label: 'Catálogo' }]} />
      <div className="mb-8 border-b border-vault-border pb-7">
        <h1 className="text-5xl tracking-wide sm:text-7xl">Explorá la bóveda</h1>
        <p className="mt-2 text-vault-secondary">Cómics, coleccionables y merchandising.</p>
      </div>
      <div className="mb-8 grid gap-4 rounded-lg border border-vault-border bg-vault-surface p-4 sm:grid-cols-3">
        <CatalogSearch
          filterKey={params.toString()}
          initial={params.get('q') ?? ''}
          search={(value) => setParams(value.trim() ? { q: value.trim() } : {}, { replace: true })}
        />
        <Select
          label="Categoría"
          value={category}
          onChange={(event) =>
            setParams(event.target.value ? { category: event.target.value } : {})
          }
        >
          <option value="">Todas las categorías</option>
          {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </Select>
        <Select
          label="Subcategoría"
          value={subcategory}
          disabled={!category}
          onChange={(event) =>
            setParams(
              event.target.value ? { category, subcategory: event.target.value } : { category },
            )
          }
        >
          <option value="">Todas las subcategorías</option>
          {category &&
            SUBCATEGORIES_BY_CATEGORY[category].map((option) => (
              <option key={option} value={option}>
                {subcategoryLabels[option]}
              </option>
            ))}
        </Select>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
          <Button
            variant="secondary"
            aria-pressed={filter?.by === 'featured'}
            onClick={() => setParams(filter?.by === 'featured' ? {} : { featured: '1' })}
          >
            Destacados
          </Button>
          {facet && (
            <span className="break-all text-sm text-vault-secondary">
              Filtro activo: {demonSlayer ? 'Demon Slayer' : facet.replace(/-/g, ' ')}
            </span>
          )}
          {params.size > 0 && (
            <Button variant="ghost" onClick={() => setParams({})}>
              Limpiar filtros
            </Button>
          )}
        </div>
      </div>
      {status === 'loading' && <SkeletonGrid count={8} />}
      {status === 'error' && (
        <Feedback kind="error" title="No pudimos cargar el catálogo">
          <Button variant="secondary" onClick={retry}>
            Reintentar
          </Button>
        </Feedback>
      )}
      {status === 'ready' &&
        (products.length ? (
          <ProductGrid products={products} />
        ) : demonSlayer ? (
          <Feedback kind="empty" title="Demon Slayer todavía no tiene productos disponibles">
            <ButtonLink to="/shop" variant="secondary">
              Explorar catálogo
            </ButtonLink>
          </Feedback>
        ) : (
          <Feedback kind="empty" title="No encontramos productos">
            <p>Probá con otro filtro o un prefijo más corto.</p>
          </Feedback>
        ))}
      {(page > 1 || hasNext) && (
        <nav
          aria-label="Páginas del catálogo"
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
        >
          <Button
            variant="secondary"
            disabled={page === 1 || status === 'loading'}
            onClick={previous}
          >
            Anterior
          </Button>
          <span aria-live="polite">Página {page}</span>
          <Button variant="secondary" disabled={!hasNext || status === 'loading'} onClick={next}>
            Siguiente
          </Button>
        </nav>
      )}
    </Container>
  )
}
