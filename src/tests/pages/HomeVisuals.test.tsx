import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HomeCategories, HomeHero } from '../../components/store/HomeVisuals'

const titles = [
  'Todos los universos. Una sola bóveda.',
  'Las leyendas nunca mueren.',
  'Más allá de lo extraordinario.',
  'Historias sin límites.',
]

function renderHero(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <HomeHero />
      <button>Fuera del carrusel</button>
    </MemoryRouter>,
  )
}

function expectSlide(index: number) {
  expect(screen.getByRole('heading', { name: titles[index] })).toBeInTheDocument()
}

function advance(milliseconds = 7000) {
  act(() => vi.advanceTimersByTime(milliseconds))
}

function mockMotion(matches: boolean) {
  const events = new EventTarget()
  vi.stubGlobal(
    'matchMedia',
    vi.fn((media: string) => ({
      media,
      matches,
      addEventListener: events.addEventListener.bind(events),
      removeEventListener: events.removeEventListener.bind(events),
    })),
  )
  return (next: boolean) =>
    act(() => {
      events.dispatchEvent(Object.assign(new Event('change'), { matches: next }))
    })
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('HomeHero', () => {
  it('provides four matching catalog CTAs, arrows and status indicators', () => {
    renderHero()
    const hero = screen.getByRole('region', { name: 'Portada destacada' })
    expect(within(hero).getByRole('link', { name: 'Explorar catálogo' })).toHaveAttribute(
      'href',
      '/shop',
    )

    for (const [index, action, href] of [
      [1, 'Explorar DC', '/shop?collection=dc'],
      [2, 'Explorar Marvel', '/shop?collection=marvel'],
      [3, 'Explorar manga', '/shop?category=comics&subcategory=manga'],
    ] as const) {
      fireEvent.click(screen.getByRole('button', { name: 'Banner siguiente' }))
      expectSlide(index)
      expect(within(hero).getByRole('link', { name: action })).toHaveAttribute('href', href)
    }
    fireEvent.click(screen.getByRole('button', { name: 'Banner siguiente' }))
    expectSlide(0)
    fireEvent.click(screen.getByRole('button', { name: 'Banner anterior' }))
    expectSlide(3)
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar Universo Marvel' }))
    expectSlide(2)
    expect(screen.getByRole('button', { name: 'Mostrar Universo Marvel' })).toHaveAttribute(
      'aria-current',
      'true',
    )
  })

  it('rotates on seven-second intervals and pauses on hover, focus and explicit request', () => {
    vi.useFakeTimers()
    renderHero()
    advance(6999)
    expectSlide(0)
    advance(1)
    expectSlide(1)
    const hero = screen.getByRole('region', { name: 'Portada destacada' })
    fireEvent.mouseEnter(hero)
    advance()
    expectSlide(1)
    fireEvent.mouseLeave(hero)
    advance()
    expectSlide(2)

    const next = screen.getByRole('button', { name: 'Banner siguiente' })
    act(() => next.focus())
    advance()
    expectSlide(2)
    fireEvent.keyDown(next, { key: 'ArrowRight' })
    expectSlide(3)
    expect(next).toHaveFocus()
    fireEvent.click(screen.getByRole('button', { name: 'Pausar rotación' }))
    act(() => screen.getByRole('button', { name: 'Fuera del carrusel' }).focus())
    advance()
    expectSlide(3)
    fireEvent.click(screen.getByRole('button', { name: 'Reanudar rotación' }))
    advance()
    expectSlide(0)
  })

  it('observes reduced motion and preserves manual controls', () => {
    vi.useFakeTimers()
    const change = mockMotion(true)
    renderHero()
    expect(screen.queryByRole('button', { name: 'Pausar rotación' })).not.toBeInTheDocument()
    advance(21000)
    expectSlide(0)
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar Universo DC' }))
    expectSlide(1)
    change(false)
    advance()
    expectSlide(2)
    change(true)
    advance()
    expectSlide(2)
  })

  it('loads only the active preview banner and falls back when an image is missing', () => {
    const { container } = renderHero('/?preview-home-media')
    const media = () => container.querySelector<HTMLImageElement>('picture img')
    expect(media()).toHaveAttribute('src', '/homepage-media.local/hero-multiverse.webp')
    expect(media()).toHaveAttribute('fetchpriority', 'high')
    fireEvent.click(screen.getByRole('button', { name: 'Banner siguiente' }))
    const image = media()
    expect(image).toHaveAttribute('src', '/homepage-media.local/hero-dc.webp')
    if (!image) throw new Error('Missing preview image')
    fireEvent.error(image)
    expect(media()).toBeNull()
    expectSlide(1)
  })
})

describe('HomeCategories', () => {
  it('marks the collectibles photo when loaded and restores the fallback on failure', () => {
    render(
      <MemoryRouter initialEntries={['/?preview-home-media']}>
        <HomeCategories />
      </MemoryRouter>,
    )
    const card = screen.getByRole('link', { name: 'Coleccionables' })
    const image = card.querySelector('picture img')
    if (!image) throw new Error('Missing collectibles preview image')
    expect(card.querySelector('picture[data-loaded]')).toBeNull()
    fireEvent.load(image)
    expect(card.querySelector('picture[data-loaded="true"]')).toBeInTheDocument()
    fireEvent.error(image)
    expect(card.querySelector('picture')).toBeNull()
    expect(card.querySelector('.home-category-emblem')).toBeInTheDocument()
    expect(card).toHaveAccessibleDescription('Personajes que cobran vida.')
    expect(card).toHaveAttribute('href', '/shop?category=collectibles')
  })

  it.each([
    ['Cómics', 'Historias que dejan huella.', 'comics'],
    ['Coleccionables', 'Personajes que cobran vida.', 'collectibles'],
    ['Merchandising', 'Llevá tu universo con vos.', 'merchandising'],
  ])('navigates via the whole %s card', (name, description, category) => {
    render(
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<HomeCategories />} />
          <Route path="/shop" element={<h1>Catálogo</h1>} />
        </Routes>
      </MemoryRouter>,
    )
    const link = screen.getByRole('link', { name })
    expect(link).toHaveAttribute('href', '/shop?category=' + category)
    expect(link).toHaveAccessibleDescription(description)
    expect(within(link).queryByRole('button')).not.toBeInTheDocument()
    expect(within(link).queryByRole('link')).not.toBeInTheDocument()
    fireEvent.click(link)
    expect(screen.getByRole('heading', { name: 'Catálogo' })).toBeInTheDocument()
  })
})
