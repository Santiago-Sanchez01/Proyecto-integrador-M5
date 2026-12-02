import { describe, expect, it } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Header from '../../components/layout/Header'
import ProductCard from '../../components/store/ProductCard'
import CartPage from '../../pages/store/CartPage'
import { createMockProduct } from '../fixtures/product.fixture'
import { renderWithProviders } from '../test-utils'

describe('shopping flow', () => {
  it('adds from a card, updates the drawer and returns keyboard focus on Escape', async () => {
    const user = userEvent.setup()
    const product = createMockProduct()
    renderWithProviders(
      <>
        <Header />
        <ProductCard product={product} />
      </>,
    )
    const add = await screen.findByRole('button', {
      name: 'Agregar ' + product.name + ' al carrito',
    })
    await user.click(add)
    expect(screen.getByRole('link', { name: product.name })).toHaveAttribute(
      'href',
      '/products/' + product.id,
    )
    const trigger = screen.getByRole('button', { name: 'Ver carrito (1 unidad)' })
    await user.click(trigger)
    const drawer = await screen.findByRole('dialog', { name: 'Mi carrito' }, { timeout: 4000 })
    expect(within(drawer).getByRole('button', { name: 'Cerrar carrito' })).toHaveFocus()
    await user.click(
      within(drawer).getByRole('button', { name: 'Aumentar cantidad de ' + product.name }),
    )
    expect(within(drawer).getByLabelText('Cantidad de ' + product.name)).toHaveTextContent('2')
    fireEvent(drawer, new Event('cancel', { cancelable: true }))
    expect(trigger).toHaveFocus()
    expect(trigger).toHaveAccessibleName('Ver carrito (2 unidades)')
  })
  it('confirms clearing the full cart before deleting lines', async () => {
    const user = userEvent.setup()
    const product = createMockProduct()
    renderWithProviders(
      <>
        <ProductCard product={product} />
        <CartPage />
      </>,
    )
    await screen.findByText('Tu carrito está vacío')
    await user.click(
      screen.getByRole('button', { name: 'Agregar ' + product.name + ' al carrito' }),
    )
    await user.click(screen.getByRole('button', { name: 'Vaciar carrito' }))
    const dialog = screen.getByRole('dialog', { name: '¿Vaciar el carrito?' })
    await user.click(within(dialog).getByRole('button', { name: 'Sí, vaciar' }))
    expect(await screen.findByText('Tu carrito está vacío')).toBeInTheDocument()
  })
})
