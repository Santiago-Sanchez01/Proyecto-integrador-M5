import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'

import CartPage from '../../pages/store/CartPage'
import { renderWithProviders } from '../test-utils'

describe('CartPage', () => {
  it('displays the pending cart state', () => {
    renderWithProviders(<CartPage />)

    expect(
      screen.getByRole('heading', {
        name: 'Mi carrito',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText(/carrito todav.a no est. habilitado/)).toBeInTheDocument()
  })

  it('allows the user to return to the catalog', () => {
    renderWithProviders(<CartPage />)

    expect(
      screen.getByRole('link', {
        name: 'Explorar catálogo',
      }),
    ).toHaveAttribute('href', '/shop')
  })
})
