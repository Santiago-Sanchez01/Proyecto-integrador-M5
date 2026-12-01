import { describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import HomePage from '../../pages/store/HomePage'
import { renderWithProviders } from '../test-utils'
import { createMockProduct } from '../fixtures/product.fixture'

vi.mock('../../services/product.service', () => ({
  listProducts: vi.fn(async () => ({ products: [createMockProduct()], nextCursor: null })),
}))

describe('HomePage', () => {
  it('renders the main Comic Vault heading', async () => {
    renderWithProviders(<HomePage />)
    expect(screen.getByRole('heading', { level: 1, name: 'COMIC VAULT' })).toBeInTheDocument()
    await within(screen.getByRole('region', { name: 'Nuevos ingresos' })).findByRole('link', {
      name: createMockProduct().name,
    })
  })
  it('displays the brand tagline', async () => {
    renderWithProviders(<HomePage />)
    expect(screen.getByText('Todos los universos. Una sola bóveda.')).toBeInTheDocument()
    await within(screen.getByRole('region', { name: 'Productos destacados' })).findByRole('link', {
      name: createMockProduct().name,
    })
  })
  it('provides category entry points', async () => {
    renderWithProviders(<HomePage />)
    expect(screen.getByRole('link', { name: 'Cómics' })).toHaveAttribute(
      'href',
      '/shop?category=comics',
    )
    await within(screen.getByRole('region', { name: 'Nuevos ingresos' })).findByRole('link', {
      name: createMockProduct().name,
    })
  })
})
