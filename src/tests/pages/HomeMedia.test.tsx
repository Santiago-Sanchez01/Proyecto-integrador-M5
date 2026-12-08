import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HomeSpotlight, HomeUniverses } from '../../components/store/HomeEditorial'
import { HomeCategories, HomeHero } from '../../components/store/HomeVisuals'

vi.mock('../../constants/home-media', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../constants/home-media')>()
  return {
    ...actual,
    homeMediaRelease: {
      ...actual.homeMediaRelease,
      assets: [
        'hero-multiverse',
        'category-collectibles',
        'universe-dc',
        'collection-optimus-prime',
      ],
    },
  }
})

function renderHomepage(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <HomeHero />
      <HomeCategories />
      <HomeUniverses />
      <HomeSpotlight />
    </MemoryRouter>,
  )
}

afterEach(() => vi.unstubAllEnvs())

describe('Public homepage media', () => {
  it('resolves approved responsive images for all four sections on a plain URL', () => {
    vi.stubEnv('DEV', false)
    const { container } = renderHomepage()
    const expected = [
      'heroes/hero-multiverse',
      'categories/category-collectibles',
      'universes/universe-dc',
      'collections/collection-optimus-prime',
    ]
    expect(
      Array.from(container.querySelectorAll('picture img'), (img) => img.getAttribute('src')),
    ).toEqual(expected.map((name) => `/images/home/${name}.webp`))
    expect(
      Array.from(container.querySelectorAll('picture source'), (img) => img.getAttribute('srcset')),
    ).toEqual(expected.map((name) => `/images/home/${name}-mobile.webp`))
    const hero = screen.getByRole('region', { name: 'Portada destacada' })
    expect(hero.querySelector('picture img')).toHaveAttribute('fetchpriority', 'high')
    const collections = screen.getByRole('region', { name: 'Piezas de colección' })
    expect(collections.querySelector('picture img')).toHaveAttribute('loading', 'lazy')
    expect(within(collections).getByText(/Imágenes de referencia temática/)).toBeInTheDocument()
  })

  it('ignores the local query in production and uses the existing fallback on failure', () => {
    vi.stubEnv('DEV', false)
    const { container } = renderHomepage('/?preview-home-media')
    expect(container.innerHTML).not.toContain('/homepage-media.local/')
    const card = screen.getByRole('link', { name: 'Coleccionables' })
    const image = card.querySelector('picture img')
    if (!image) throw new Error('Expected approved media in card')
    fireEvent.error(image)
    expect(card.querySelector('picture')).toBeNull()
    expect(card.querySelector('.home-category-emblem')).toBeInTheDocument()
    expect(card).toHaveAccessibleDescription('Personajes que cobran vida.')
    fireEvent.click(screen.getByRole('button', { name: 'Banner siguiente' }))
    const hero = screen.getByRole('region', { name: 'Portada destacada' })
    expect(hero.querySelector('picture')).toBeNull()
    expect(within(hero).getByRole('link', { name: 'Explorar DC' })).toBeInTheDocument()
  })
})
