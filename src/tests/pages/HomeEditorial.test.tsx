import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { HomeSpotlight, HomeUniverses } from '../../components/store/HomeEditorial'

function renderEditorial() {
  return render(
    <MemoryRouter>
      <HomeUniverses />
      <HomeSpotlight />
    </MemoryRouter>,
  )
}

describe('HomeEditorial', () => {
  it('gives keyboard users direct links to the three universe collections', async () => {
    renderEditorial()
    const user = userEvent.setup()
    for (const [label, id] of [
      ['DC', 'dc'],
      ['Marvel', 'marvel'],
      ['Demon Slayer', 'demon-slayer'],
    ]) {
      const link = screen.getByRole('link', { name: label })
      await user.tab()
      expect(link).toHaveFocus()
      expect(link).toHaveAttribute('href', '/shop?collection=' + id)
    }
  })

  it('routes editorial references to collections and preserves limited-edition discovery', () => {
    renderEditorial()
    const spotlight = within(screen.getByRole('region', { name: 'Piezas de colección' }))
    expect(spotlight.getByRole('heading', { name: 'Optimus Prime' })).toBeInTheDocument()
    expect(spotlight.getByRole('heading', { name: 'Darth Vader' })).toBeInTheDocument()
    expect(
      spotlight.getByRole('link', { name: 'Explorar colección de Transformers' }),
    ).toHaveAttribute('href', '/shop?collection=transformers')
    expect(
      spotlight.getByRole('link', { name: 'Explorar colección de Star Wars' }),
    ).toHaveAttribute('href', '/shop?collection=star-wars')
    expect(spotlight.getByRole('link', { name: 'Ver ediciones limitadas' })).toHaveAttribute(
      'href',
      '/shop?category=collectibles&subcategory=limited-editions',
    )
  })
})
