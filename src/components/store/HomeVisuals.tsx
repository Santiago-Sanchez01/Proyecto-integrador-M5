import { useEffect, useId, useState } from 'react'
import { BookOpen, Box, ChevronLeft, ChevronRight, Pause, Play, Shirt } from 'lucide-react'
import { Link } from 'react-router-dom'
import vaultLogo from '../../assets/vault-logo.svg'
import { useLocalHomeMedia } from '../../hooks/useLocalHomeMedia'
import { catalogUrl } from '../../utils/catalog-query'
import { ButtonLink } from '../ui/Controls'
import { Container, SectionHeading } from '../ui/Layout'
import './HomeVisuals.css'

const slides = [
  {
    image: 'hero-multiverse',
    label: 'Multiverse',
    title: 'Todos los universos. Una sola bóveda.',
    action: 'Explorar catálogo',
    to: '/shop',
  },
  {
    image: 'hero-dc',
    label: 'Universo DC',
    title: 'Las leyendas nunca mueren.',
    action: 'Explorar DC',
    to: catalogUrl({ collection: 'dc' }),
  },
  {
    image: 'hero-marvel',
    label: 'Universo Marvel',
    title: 'Más allá de lo extraordinario.',
    action: 'Explorar Marvel',
    to: catalogUrl({ collection: 'marvel' }),
  },
  {
    image: 'hero-manga',
    label: 'Manga & Anime',
    title: 'Historias sin límites.',
    action: 'Explorar manga',
    to: catalogUrl({ category: 'comics', subcategory: 'manga' }),
  },
]

const categories = [
  { id: 'comics', label: 'Cómics', description: 'Historias que dejan huella.', icon: BookOpen },
  {
    id: 'collectibles',
    label: 'Coleccionables',
    description: 'Personajes que cobran vida.',
    icon: Box,
  },
  {
    id: 'merchandising',
    label: 'Merchandising',
    description: 'Llevá tu universo con vos.',
    icon: Shirt,
  },
]

const motionPreference = '(prefers-reduced-motion: reduce)'
const control =
  'grid size-11 shrink-0 place-items-center rounded-full border border-white/20 bg-vault-background/80 text-vault-text hover:border-vault-gold hover:text-vault-gold'

export function LocalMedia({
  name,
  priority = false,
  lazy = false,
}: {
  name: string
  priority?: boolean
  lazy?: boolean
}) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  if (!import.meta.env.DEV || failed) return null
  const base = '/homepage-media.local/' + name
  return (
    <picture className={'home-media home-media--' + name} data-loaded={loaded || undefined}>
      <source media="(max-width: 767px)" srcSet={base + '-mobile.webp'} />
      <img
        src={base + '.webp'}
        alt=""
        loading={lazy ? 'lazy' : 'eager'}
        fetchPriority={priority ? 'high' : 'auto'}
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
      />
    </picture>
  )
}

export function HomeHero() {
  const slideId = useId()
  const preview = useLocalHomeMedia()
  const [index, setIndex] = useState(0)
  const [reduced, setReduced] = useState(
    () => window.matchMedia?.(motionPreference)?.matches ?? false,
  )
  const [paused, setPaused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const playing = !reduced && !paused && !hovered && !focused
  const slide = slides[index]

  useEffect(() => {
    const query = window.matchMedia?.(motionPreference)
    if (!query) return
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => {
      setIndex((current) => (current + 1) % slides.length)
    }, 7000)
    return () => window.clearTimeout(timer)
  }, [index, playing])

  function move(step: number) {
    setIndex((current) => (current + step + slides.length) % slides.length)
  }

  return (
    <section
      aria-label="Portada destacada"
      aria-roledescription="carrusel"
      className="vault-hero home-hero relative isolate border-b border-vault-border"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
      }}
      onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault()
          move(event.key === 'ArrowRight' ? 1 : -1)
        }
      }}
    >
      <h1 className="sr-only">COMIC VAULT</h1>
      <Container className="home-hero-inner relative">
        <div id={slideId} aria-live={playing ? 'off' : 'polite'} aria-atomic="true">
          <div
            aria-label={`${index + 1} de ${slides.length}`}
            aria-roledescription="diapositiva"
            role="group"
            className="home-hero-panel"
          >
            <div className="home-hero-art" aria-hidden="true">
              <img src={vaultLogo} alt="" className="home-hero-emblem" />
              {preview && (
                <LocalMedia key={slide.image} name={slide.image} priority={index === 0} />
              )}
            </div>
            <div className="home-hero-copy">
              <img src={vaultLogo} alt="" width="44" height="44" className="mb-4 hidden md:block" />
              <p className="mb-2 text-sm font-bold uppercase tracking-[.2em] text-vault-gold">
                {slide.label}
              </p>
              <h2 className="home-hero-title">{slide.title}</h2>
              <ButtonLink size="large" to={slide.to}>
                {slide.action}
              </ButtonLink>
            </div>
          </div>
        </div>
        <div className="home-hero-controls" role="group" aria-label="Controles de portada">
          {!reduced && (
            <button
              type="button"
              className={control}
              aria-label={paused ? 'Reanudar rotación' : 'Pausar rotación'}
              aria-controls={slideId}
              onClick={() => setPaused((current) => !current)}
            >
              {paused ? <Play size={17} aria-hidden /> : <Pause size={17} aria-hidden />}
            </button>
          )}
          <button
            type="button"
            className={control}
            aria-label="Banner anterior"
            aria-controls={slideId}
            onClick={() => move(-1)}
          >
            <ChevronLeft size={22} aria-hidden />
          </button>
          {slides.map(({ label }, position) => (
            <button
              key={label}
              type="button"
              aria-label={`Mostrar ${label}`}
              aria-current={index === position ? 'true' : undefined}
              aria-controls={slideId}
              className="grid size-11 shrink-0 place-items-center rounded-full"
              onClick={() => setIndex(position)}
            >
              <span
                aria-hidden
                className={`block size-2.5 rounded-full border border-vault-gold ${index === position ? 'bg-vault-gold' : ''}`}
              />
            </button>
          ))}
          <button
            type="button"
            className={control}
            aria-label="Banner siguiente"
            aria-controls={slideId}
            onClick={() => move(1)}
          >
            <ChevronRight size={22} aria-hidden />
          </button>
        </div>
      </Container>
    </section>
  )
}

export function HomeCategories() {
  const preview = useLocalHomeMedia()
  const descriptionPrefix = useId()
  return (
    <section className="py-12 sm:py-16">
      <Container>
        <SectionHeading title="Elegí tu universo" eyebrow="Explorá por categoría" />
        <div className="grid gap-4 md:grid-cols-3 lg:gap-6">
          {categories.map(({ id, label, description, icon: Icon }) => (
            <Link
              key={id}
              to={catalogUrl({ category: id })}
              className="vault-category home-category relative isolate flex flex-col justify-end overflow-hidden rounded-lg border border-vault-border p-5 hover:border-vault-gold lg:p-6"
              aria-label={label}
              aria-describedby={descriptionPrefix + id}
            >
              <Icon
                className="home-category-emblem absolute right-7 top-7 size-20 text-vault-gold/45"
                aria-hidden
              />
              {preview && <LocalMedia name={`category-${id}`} lazy />}
              <div className="relative">
                <h3 className="text-[clamp(2rem,4.35vw,3.5rem)] leading-none tracking-wide">
                  {label}
                </h3>
                <p
                  id={descriptionPrefix + id}
                  className="mt-2 text-sm text-vault-text sm:text-base"
                >
                  {description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  )
}
