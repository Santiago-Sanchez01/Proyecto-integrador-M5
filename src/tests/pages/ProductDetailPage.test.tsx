import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router-dom'
import ProductDetailPage from '../../pages/store/ProductDetailPage'
import { getProduct } from '../../services/product.service'
import { renderWithProviders } from '../test-utils'
import { createMockProduct } from '../fixtures/product.fixture'

vi.mock('../../services/product.service', () => ({
  getProduct: vi.fn(),
  listProducts: vi.fn(async () => ({ products: [], nextCursor: null })),
}))

function renderProductDetail(productId: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/products/:id" element={<ProductDetailPage />} />
    </Routes>,
    { initialEntries: [`/products/${productId}`] },
  )
}
describe('ProductDetailPage', () => {
  it('renders name and specifications from the document', async () => {
    const product = createMockProduct()
    vi.mocked(getProduct).mockResolvedValueOnce(product)
    renderProductDetail(product.id)
    expect(await screen.findByRole('heading', { name: product.name, level: 1 })).toBeInTheDocument()
    expect(screen.getByText(product.specifications.publisher)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Agregar al carrito' })).toBeDisabled()
  })
  it.each(['demo', 'batman-001', 'berserk-001'])(
    'queries the dynamic identifier %s',
    async (id) => {
      vi.mocked(getProduct).mockResolvedValueOnce(null)
      renderProductDetail(id)
      await screen.findByText('Producto no disponible')
      expect(getProduct).toHaveBeenCalledWith(id)
    },
  )
  it('provides a catalog link for unavailable products', async () => {
    vi.mocked(getProduct).mockResolvedValueOnce(createMockProduct({ active: false }))
    renderProductDetail('unavailable')
    expect(await screen.findByRole('link', { name: 'Volver al catálogo' })).toHaveAttribute(
      'href',
      '/shop',
    )
  })
  it('disables purchase and quantity for a product without stock', async () => {
    vi.mocked(getProduct).mockResolvedValueOnce(createMockProduct({ stock: 0 }))
    renderProductDetail('sold-out')
    expect(await screen.findByRole('button', { name: 'Producto agotado' })).toBeDisabled()
    expect(screen.queryByLabelText('Cantidad')).not.toBeInTheDocument()
  })
})
