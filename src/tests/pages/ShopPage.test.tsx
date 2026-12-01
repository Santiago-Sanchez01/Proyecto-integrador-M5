import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ShopPage from '../../pages/store/ShopPage'
import ProductsProvider from '../../contexts/ProductsProvider'
import { listProducts } from '../../services/product.service'
import { renderWithProviders } from '../test-utils'
import { createMockProduct } from '../fixtures/product.fixture'

vi.mock('../../services/product.service', () => ({ listProducts: vi.fn() }))

const product = createMockProduct()
const page = { products: [product], nextCursor: null }
const renderShop = (path = '/shop') =>
  renderWithProviders(
    <ProductsProvider>
      <ShopPage />
    </ProductsProvider>,
    { initialEntries: [path] },
  )
afterEach(() => vi.useRealTimers())

describe('ShopPage', () => {
  it('renders the catalog heading and loading state', async () => {
    vi.mocked(listProducts).mockResolvedValueOnce(page)
    renderShop()
    expect(screen.getByRole('heading', { name: 'Explorá la bóveda', level: 1 })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Cargando productos')
    await screen.findByRole('link', { name: product.name })
  })
  it('provides a link to the product detail', async () => {
    vi.mocked(listProducts).mockResolvedValueOnce(page)
    renderShop('/shop?character=batman')
    expect(await screen.findByRole('link', { name: product.name })).toHaveAttribute(
      'href',
      '/products/' + product.id,
    )
    expect(listProducts).toHaveBeenCalledWith({ by: 'character', value: 'batman' }, undefined)
  })
  it('reports a failed read, retries and shows an empty result', async () => {
    vi.mocked(listProducts)
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ products: [], nextCursor: null })
    renderShop()
    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar el catálogo')
    await userEvent.setup().click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('No encontramos productos')).toBeInTheDocument()
  })
  it('offers a retry when the backend does not answer', async () => {
    vi.useFakeTimers()
    vi.mocked(listProducts).mockImplementationOnce(() => new Promise(() => undefined))
    renderShop()
    await act(async () => vi.advanceTimersByTimeAsync(15000))
    expect(screen.getByRole('alert')).toHaveTextContent('No pudimos cargar el catálogo')
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeEnabled()
  })
  it('debounces the prefix and retains input focus when updating the URL', async () => {
    vi.mocked(listProducts).mockResolvedValue(page)
    renderShop('/shop?category=comics')
    await screen.findByRole('link', { name: product.name })
    vi.useFakeTimers()
    const input = screen.getByRole('searchbox', { name: 'Buscar por nombre' })
    input.focus()
    fireEvent.change(input, { target: { value: 'Bátman' } })
    await act(async () => vi.advanceTimersByTimeAsync(299))
    expect(listProducts).toHaveBeenCalledTimes(1)
    await act(async () => vi.advanceTimersByTimeAsync(1))
    expect(listProducts).toHaveBeenLastCalledWith({ by: 'prefix', value: 'batman' }, undefined)
    expect(input).toHaveFocus()
    expect(screen.getByRole('combobox', { name: 'Categoría' })).toHaveValue('')
  })
  it('applies category and subcategory together', async () => {
    vi.mocked(listProducts).mockResolvedValue(page)
    renderShop('/shop?category=comics')
    await screen.findByRole('link', { name: product.name })
    await userEvent
      .setup()
      .selectOptions(screen.getByRole('combobox', { name: 'Subcategoría' }), 'manga')
    expect(listProducts).toHaveBeenLastCalledWith(
      { by: 'category', category: 'comics', subcategory: 'manga' },
      undefined,
    )
  })
})
