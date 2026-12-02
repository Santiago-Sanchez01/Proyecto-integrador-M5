import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'

import CartPage from '../../pages/store/CartPage'
import { renderWithProviders } from '../test-utils'

describe('CartPage', () => {
  it('displays the empty cart state', async () => {
    renderWithProviders(<CartPage />)

    expect(
      screen.getByRole('heading', {
        name: 'Mi carrito',
      }),
    ).toBeInTheDocument()
    expect(await screen.findByText('Tu carrito está vacío')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Finalizar compra' })).toBeDisabled()
  })

  it('allows the user to return to the catalog', async () => {
    renderWithProviders(<CartPage />)

    expect(
      await screen.findByRole('link', {
        name: 'Explorar catálogo',
      }),
    ).toHaveAttribute('href', '/shop')
  })
})
