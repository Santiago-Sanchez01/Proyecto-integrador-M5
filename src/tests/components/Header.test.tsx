import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import Header from '../../components/layout/Header'
import { renderWithProviders } from '../test-utils'

describe('Header', () => {
  it('opens the desktop category menu and restores focus on Escape', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Header />)
    const toggle = screen.getByRole('button', { name: 'Categorías' })
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    const manga = screen.getByRole('link', { name: 'Manga' })
    expect(manga).toHaveAttribute('href', '/shop?category=comics&subcategory=manga')
    manga.focus()
    await user.keyboard('{Escape}')
    expect(toggle).toHaveFocus()
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })
  it('renders the main navigation links', () => {
    renderWithProviders(<Header />)

    const navigation = screen.getByRole('navigation', {
      name: 'Navegación principal',
    })

    expect(within(navigation).getByRole('link', { name: 'Inicio' })).toHaveAttribute('href', '/')

    expect(within(navigation).getByRole('link', { name: 'Catálogo' })).toHaveAttribute(
      'href',
      '/shop',
    )
  })

  it('renders an accessible cart dialog trigger with the unit count', () => {
    renderWithProviders(<Header />)

    expect(screen.getByRole('button', { name: 'Ver carrito (0 unidades)' })).toHaveAttribute(
      'aria-haspopup',
      'dialog',
    )
  })

  it('marks the current route as active', () => {
    renderWithProviders(<Header />, {
      initialEntries: ['/shop'],
    })

    const navigation = screen.getByRole('navigation', {
      name: 'Navegación principal',
    })

    expect(within(navigation).getByRole('link', { name: 'Catálogo' })).toHaveAttribute(
      'aria-current',
      'page',
    )

    expect(within(navigation).getByRole('link', { name: 'Inicio' })).not.toHaveAttribute(
      'aria-current',
    )
  })

  it('starts with the mobile menu closed', () => {
    renderWithProviders(<Header />)

    expect(screen.getByRole('button', { name: 'Abrir menú' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  it('opens and closes the mobile menu', async () => {
    const user = userEvent.setup()

    renderWithProviders(<Header />)

    await user.click(screen.getByRole('button', { name: 'Abrir menú' }))

    const closeButton = screen.getByRole('button', {
      name: 'Cerrar menú',
    })

    expect(closeButton).toHaveAttribute('aria-expanded', 'true')

    await user.click(closeButton)

    expect(screen.getByRole('button', { name: 'Abrir menú' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  it('closes the mobile menu after selecting a link', async () => {
    const user = userEvent.setup()

    renderWithProviders(<Header />)

    await user.click(screen.getByRole('button', { name: 'Abrir menú' }))

    const mobileNavigation = screen.getByRole('navigation', {
      name: 'Navegación móvil',
    })

    await user.click(
      within(mobileNavigation).getByRole('link', {
        name: 'Catálogo',
      }),
    )

    expect(screen.getByRole('button', { name: 'Abrir menú' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })
})
