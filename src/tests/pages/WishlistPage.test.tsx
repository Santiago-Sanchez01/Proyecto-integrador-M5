import { fireEvent, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import Header from '../../components/layout/Header'
import ProductCard from '../../components/store/ProductCard'
import WishlistPage from '../../pages/store/WishlistPage'
import { getActiveProductsByIds } from '../../services/product.service'
import { saveGuestWishlist, readGuestWishlist } from '../../utils/wishlist-storage'
import { createMockProduct } from '../fixtures/product.fixture'
import { renderWithProviders } from '../test-utils'

vi.mock('../../services/product.service', () => ({ getActiveProductsByIds: vi.fn() }))

beforeEach(() => {
  vi.mocked(getActiveProductsByIds).mockReset()
})

describe('Mi Bóveda y vista rápida', () => {
  it('revisa disponibilidad, conserva el favorito agotado y permite quitar un producto inactivo', async () => {
    const product = createMockProduct({ stock: 0 })
    saveGuestWishlist([product.id, 'inactive-product'])
    vi.mocked(getActiveProductsByIds).mockResolvedValue([product])
    renderWithProviders(<WishlistPage />)
    expect(await screen.findByText(product.name)).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Agregar ' + product.name + ' al carrito' }),
    ).toBeDisabled()
    expect(screen.getByText('inactive-product')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Quitar de Mi Bóveda' }))
    expect(readGuestWishlist()).toEqual([product.id])
  })

  it('ofrece reintento después de un error al leer productos guardados', async () => {
    const product = createMockProduct()
    saveGuestWishlist([product.id])
    vi.mocked(getActiveProductsByIds)
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce([product])
    renderWithProviders(<WishlistPage />)
    expect(await screen.findByText('No pudimos cargar tus productos guardados')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText(product.name)).toBeInTheDocument()
  })

  it('gestiona foco y Escape, guarda favoritos y agrega la cantidad seleccionada al carrito', async () => {
    const product = createMockProduct({ stock: 5 })
    vi.mocked(getActiveProductsByIds).mockResolvedValue([product])
    const user = userEvent.setup()
    renderWithProviders(
      <>
        <Header />
        <ProductCard product={product} />
      </>,
    )
    const trigger = screen.getByRole('button', { name: 'Vista rápida: ' + product.name })
    trigger.focus()
    await user.keyboard('{Enter}')
    const panel = await screen.findByRole('dialog', { name: 'Vista rápida' })
    expect(within(panel).getByRole('button', { name: 'Cerrar vista rápida' })).toHaveFocus()
    expect(document.body.style.overflow).toBe('hidden')
    await user.selectOptions(await within(panel).findByLabelText('Cantidad'), '2')
    const heart = within(panel).getByRole('button', {
      name: 'Guardar en Mi Bóveda: ' + product.name,
    })
    await user.click(heart)
    expect(heart).toHaveAttribute('aria-pressed', 'true')
    await user.click(within(panel).getByRole('button', { name: 'Agregar al carrito' }))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Ver carrito (2 unidades)' })).toBeInTheDocument(),
    )
    fireEvent(panel, new Event('cancel', { cancelable: true }))
    expect(trigger).toHaveFocus()
    expect(document.body.style.overflow).toBe('')
  })

  it('no ofrece compra en la vista rápida si el producto dejó de estar activo', async () => {
    const product = createMockProduct()
    vi.mocked(getActiveProductsByIds).mockResolvedValueOnce([])
    renderWithProviders(<ProductCard product={product} />)
    await userEvent.click(screen.getByRole('button', { name: 'Vista rápida: ' + product.name }))
    const panel = await screen.findByRole('dialog', { name: 'Vista rápida' })
    expect(await within(panel).findByText('Producto no disponible')).toBeInTheDocument()
    expect(within(panel).queryByRole('button', { name: 'Agregar al carrito' })).toBeNull()
  })
})
