import { useId } from 'react'
import { ArrowRight, Layers } from 'lucide-react'
import { Link } from 'react-router-dom'
import { DEMON_SLAYER_COLLECTION } from '../../constants/collections'
import { useLocalHomeMedia } from '../../hooks/useLocalHomeMedia'
import { catalogUrl } from '../../utils/catalog-query'
import { ButtonLink } from '../ui/Controls'
import { Container, SectionHeading } from '../ui/Layout'
import { LocalMedia } from './HomeVisuals'
import './HomeEditorial.css'

const universes = [
  { id: 'dc', label: 'DC' },
  { id: 'marvel', label: 'Marvel' },
  { id: DEMON_SLAYER_COLLECTION, label: 'Demon Slayer' },
]

const spotlights = [
  { id: 'transformers', label: 'Transformers', name: 'Optimus Prime', image: 'optimus-prime' },
  { id: 'star-wars', label: 'Star Wars', name: 'Darth Vader', image: 'star-wars' },
]

const previewManifest = import.meta.env.DEV
  ? import.meta.glob<string[]>('/homepage-media.local/editorial-ready.json', {
      eager: true,
      import: 'default',
    })
  : {}
const previewImages = Object.values(previewManifest).flat()

export function HomeUniverses() {
  const preview = useLocalHomeMedia()
  return (
    <section
      aria-label="Explorá por universos"
      className="border-t border-vault-border py-12 sm:py-16"
    >
      <Container>
        <SectionHeading title="Explorá por universos" />
        <div className="grid gap-4 sm:grid-cols-3 lg:gap-6">
          {universes.map(({ id, label }) => {
            const image = 'universe-' + id
            return (
              <Link
                key={id}
                to={catalogUrl({ collection: id })}
                aria-label={label}
                className="home-universe-card home-editorial-card relative isolate grid place-items-center rounded-lg border border-vault-border hover:border-vault-gold"
              >
                <span className="home-universe-title font-display text-4xl tracking-wide">
                  {label}
                </span>
                {preview && previewImages.includes(image) && <LocalMedia name={image} lazy />}
                <ArrowRight
                  className="absolute bottom-3 right-3 size-5 text-vault-gold"
                  aria-hidden="true"
                />
              </Link>
            )
          })}
        </div>
        <details className="mt-6 rounded-lg border border-vault-border bg-vault-surface px-4">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-vault-secondary hover:text-vault-gold">
            Más personajes, universos y editoriales
          </summary>
          <div className="flex flex-wrap gap-2 pb-4">
            {[
              { label: 'Batman', to: catalogUrl({ character: 'batman' }) },
              { label: 'Spider-Man', to: catalogUrl({ character: 'spider-man' }) },
              { label: 'Akira', to: catalogUrl({ collection: 'akira' }) },
              ...['Ovni Press', 'Panini', 'Ivrea', 'Planeta Cómic'].map((label) => ({
                label,
                to: catalogUrl({ publisher: label }),
              })),
            ].map(({ label, to }) => (
              <ButtonLink key={to} variant="secondary" to={to}>
                {label}
              </ButtonLink>
            ))}
          </div>
        </details>
      </Container>
    </section>
  )
}

export function HomeSpotlight() {
  const preview = useLocalHomeMedia()
  const note = useId()
  const imagesVisible =
    preview && spotlights.some(({ image }) => previewImages.includes('collection-' + image))
  return (
    <section
      aria-label="Piezas de colección"
      className="border-t border-vault-border py-12 sm:py-16"
    >
      <Container>
        <div className="mx-auto max-w-[900px]">
          <SectionHeading eyebrow="Collector's Edition" title="Piezas de colección" />
          <p className="-mt-4 mb-6 text-vault-secondary">
            Más que personajes. Piezas que cuentan historias.
          </p>
          <div className="grid gap-4 md:grid-cols-2 lg:gap-6">
            {spotlights.map(({ id, label, name, image }) => (
              <article
                key={id}
                className="home-spotlight overflow-hidden rounded-lg border border-vault-border"
              >
                <div className="home-spotlight-art relative">
                  <Layers className="home-spotlight-emblem" strokeWidth={0.65} aria-hidden="true" />
                  {preview && previewImages.includes('collection-' + image) && (
                    <LocalMedia name={'collection-' + image} lazy />
                  )}
                </div>
                <div className="border-t border-vault-border bg-vault-surface p-5 sm:p-7">
                  <p className="text-xs font-bold uppercase tracking-widest text-vault-gold">
                    {label}
                  </p>
                  <h3 className="mb-4 mt-2 text-5xl tracking-wide sm:text-6xl">{name}</h3>
                  <Link
                    className="inline-flex min-h-11 items-center gap-2 rounded-md border border-vault-gold/40 bg-vault-background/90 px-4 text-sm font-semibold text-vault-text hover:border-vault-gold hover:text-vault-gold"
                    to={catalogUrl({ collection: id })}
                    aria-label={'Explorar colección de ' + label}
                    aria-describedby={imagesVisible ? note : undefined}
                  >
                    Explorar colección <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
          {imagesVisible && (
            <p id={note} className="mt-4 text-sm text-vault-secondary">
              Imágenes de referencia temática. Pueden diferir de los productos disponibles.
            </p>
          )}
          <div className="mt-5">
            <ButtonLink
              variant="ghost"
              to={catalogUrl({ category: 'collectibles', subcategory: 'limited-editions' })}
            >
              Ver ediciones limitadas
            </ButtonLink>
          </div>
        </div>
      </Container>
    </section>
  )
}
