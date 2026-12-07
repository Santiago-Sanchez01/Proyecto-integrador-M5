import type { ContextType } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import CheckoutPage from '../../pages/checkout/CheckoutPage'
import OrdersPage from '../../pages/orders/OrdersPage'
import OrderDetailPage from '../../pages/orders/OrderDetailPage'
import { AuthContext } from '../../contexts/auth-context'
import { CartContext } from '../../contexts/cart-context'
import { calculateCartSummary, createCartItem } from '../../utils/cart.utils'
import { createMockProduct } from '../fixtures/product.fixture'
import {
  CheckoutError,
  checkoutMarker,
  lookupCheckout,
  submitOrder,
} from '../../services/checkout.service'
import { getOrder, listMyOrders } from '../../services/order.service'

vi.mock('../../services/cart.service', () => ({
  getCheckoutCartRevision: vi.fn(async () => '1:2'),
}))
vi.mock('../../services/order.service', () => ({ getOrder: vi.fn(), listMyOrders: vi.fn() }))
vi.mock('../../services/checkout.service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../services/checkout.service')>()),
  checkoutMarker: vi.fn(() => null),
  lookupCheckout: vi.fn(async () => null),
  submitOrder: vi.fn(),
}))
const noop = () => undefined
const asyncNoop = async () => undefined
const buyer: NonNullable<ContextType<typeof AuthContext>> = {
  status: 'authenticated',
  user: {
    uid: 'buyer',
    email: 'buyer@example.test',
    displayName: 'Ana Pérez',
    photoURL: null,
    role: 'customer',
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  error: null,
  isAdmin: false,
  actionError: null,
  retryProfile: noop,
  refreshClaims: asyncNoop,
  updateProfile: asyncNoop,
  login: asyncNoop,
  register: asyncNoop,
  loginWithGoogle: asyncNoop,
  logout: asyncNoop,
  resetPassword: asyncNoop,
  clearError: noop,
}
const product = createMockProduct({ stock: 10 })
function mount(path = '/checkout', items = [createCartItem(product, 1)]) {
  const cart: NonNullable<ContextType<typeof CartContext>> = {
    items,
    summary: calculateCartSummary(items),
    syncStatus: 'idle',
    error: null,
    canEdit: true,
    drawerOpen: false,
    notice: null,
    addItem: noop,
    removeItem: noop,
    updateQuantity: noop,
    clearCart: noop,
    retry: noop,
    openDrawer: noop,
    closeDrawer: noop,
    dismissNotice: noop,
  }
  return render(
    <AuthContext.Provider value={buyer}>
      <CartContext.Provider value={cart}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/orders/:id" element={<OrderDetailPage />} />
          </Routes>
        </MemoryRouter>
      </CartContext.Provider>
    </AuthContext.Provider>,
  )
}
async function shipping(user: ReturnType<typeof userEvent.setup>) {
  for (const [label, value] of [
    ['Teléfono', '1155551234'],
    ['Calle', 'Avenida de Mayo'],
    ['Número', '150'],
    ['Localidad', 'La Plata'],
    ['Código postal', '1900'],
  ]) {
    await user.type(screen.getByLabelText(label, { exact: false }), value)
  }
  await user.selectOptions(screen.getByLabelText(/Provincia/), 'Buenos Aires')
  await user.click(screen.getByRole('button', { name: 'Continuar al pago' }))
}
async function showReview(user: ReturnType<typeof userEvent.setup>) {
  await shipping(user)
  await user.selectOptions(screen.getByLabelText(/Método de pago simulado/), 'mercado-pago')
  await user.click(screen.getByRole('button', { name: 'Revisar pedido' }))
}
describe('checkout and order screens', () => {
  it('blocks checkout for an empty cart', () => {
    mount('/checkout', [])
    expect(screen.getByText('Tu carrito está vacío')).toBeInTheDocument()
  })
  it('looks up a persisted purchase after reload before offering another submission', async () => {
    const id = 'f70b4a41-1280-48d8-b852-9b57b7b68cf2'
    vi.mocked(checkoutMarker).mockReturnValueOnce(id).mockReturnValueOnce(id)
    vi.mocked(lookupCheckout).mockResolvedValueOnce({
      orderId: 'existing',
      cartCleaned: false,
      status: 'cancelled',
    })
    vi.mocked(getOrder).mockResolvedValueOnce(null)
    mount('/checkout', [])
    expect(await screen.findByRole('heading', { name: 'Detalle del pedido' })).toBeInTheDocument()
    expect(lookupCheckout).toHaveBeenCalledWith('buyer', id)
    expect(checkoutMarker).toHaveBeenCalledWith('buyer', null, id)
    expect(submitOrder).not.toHaveBeenCalled()
  })
  it('validates the address and retains fields on back navigation', async () => {
    const user = userEvent.setup()
    mount()
    await user.click(screen.getByRole('button', { name: 'Continuar al pago' }))
    expect(screen.getByRole('heading', { name: 'Datos de envío' })).toBeInTheDocument()
    await shipping(user)
    expect(screen.getByLabelText(/Método de pago simulado/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Volver a envío' }))
    expect(screen.getByLabelText(/Teléfono/)).toHaveValue('1155551234')
    expect(screen.getByLabelText(/Provincia/)).toHaveValue('Buenos Aires')
    expect(screen.getByRole('heading', { name: 'Datos de envío' })).toHaveFocus()
  })
  it('asks for explicit confirmation of changed prices and reuses the same ID after an ambiguous error', async () => {
    const user = userEvent.setup()
    vi.mocked(submitOrder)
      .mockRejectedValueOnce(
        new CheckoutError('price-changed', {
          prices: { [product.id]: 2_000_000 },
          shippingInCents: 999_000,
        }),
      )
      .mockRejectedValueOnce(new CheckoutError('checkout-unavailable'))
      .mockResolvedValueOnce({ orderId: 'confirmed', cartCleaned: true })
    vi.mocked(getOrder).mockResolvedValue(null)
    mount()
    await showReview(user)
    await user.click(screen.getByRole('button', { name: 'Confirmar compra simulada' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Cambiaron los importes')
    expect(submitOrder).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole('button', { name: 'Confirmar compra simulada' }))
    await screen.findByRole('button', { name: 'Reintentar mismo pedido' })
    await user.click(screen.getByRole('button', { name: 'Reintentar mismo pedido' }))
    const requests = vi.mocked(submitOrder).mock.calls.map(([, request]) => request)
    expect(requests[0].checkoutId).not.toBe(requests[1].checkoutId)
    expect(requests[1]).toEqual(requests[2])
    expect(requests[2].review).toEqual({
      prices: { [product.id]: 2_000_000 },
      shippingInCents: 999_000,
    })
    expect(requests[2].payment).toEqual({ method: 'mercado-pago', simulated: true })
    await screen.findByText('Pedido no disponible')
  })
  it('shows an empty history, then an error that can be retried', async () => {
    const user = userEvent.setup()
    vi.mocked(listMyOrders)
      .mockRejectedValueOnce(new Error('unavailable'))
      .mockResolvedValueOnce([])
    mount('/orders')
    expect(screen.getByRole('status')).toHaveTextContent('Cargando pedidos')
    await screen.findByText('No pudimos cargar tus pedidos')
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('Todavía no tenés pedidos')).toBeInTheDocument()
  })
})
