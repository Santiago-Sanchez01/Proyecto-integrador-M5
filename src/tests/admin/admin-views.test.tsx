import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FirebaseError } from 'firebase/app'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AdminProducts, AdminOrders } from '../../pages/admin/AdminLists'
import AdminDashboard from '../../pages/admin/AdminDashboard'
import AdminProductForm from '../../pages/admin/AdminProductForm'
import { listCatalog, listOrders, loadAnalytics } from '../../services/admin-data'
import { adminRequest } from '../../services/admin-api'
vi.mock('../../services/admin-data', () => ({
  listCatalog: vi.fn(),
  listOrders: vi.fn(),
  loadAnalytics: vi.fn(),
  getCatalogEntry: vi.fn(),
}))
vi.mock('../../services/admin-api', () => ({ adminRequest: vi.fn(), AdminApiError: Error }))
describe('administration screens', () => {
  it('updates catalog filters and preserves the empty pagination outcome', async () => {
    const user = userEvent.setup()
    vi.mocked(listCatalog).mockResolvedValue({ items: [], next: undefined })
    render(
      <MemoryRouter>
        <AdminProducts />
      </MemoryRouter>,
    )
    expect(await screen.findByText('No hay productos para estos filtros')).toBeInTheDocument()
    await user.type(screen.getByRole('searchbox'), '  Batman')
    await user.selectOptions(screen.getByLabelText('Categoría'), 'comics')
    await user.selectOptions(screen.getByLabelText('Estado'), 'inactive')
    await user.click(screen.getByRole('button', { name: 'Aplicar filtros' }))
    expect(listCatalog).toHaveBeenLastCalledWith(
      { category: 'comics', active: false, search: '  Batman' },
      undefined,
    )
    expect(await screen.findByRole('button', { name: 'Siguiente' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Limpiar filtros' }))
    expect(screen.getByRole('searchbox')).toHaveValue('')
    expect(screen.getByLabelText('Categoría')).toHaveValue('')
    expect(screen.getByLabelText('Estado')).toHaveValue('all')
    expect(listCatalog).toHaveBeenLastCalledWith({ search: '' }, undefined)
    expect(await screen.findByText('Página 1')).toBeInTheDocument()
  })
  it('shows the original Firebase code for the active comics query without exposing its details', async () => {
    const user = userEvent.setup()
    const error = new FirebaseError(
      'failed-precondition',
      'The query requires an index. private-link',
    )
    vi.mocked(listCatalog)
      .mockResolvedValueOnce({ items: [], next: undefined })
      .mockRejectedValueOnce(error)
      .mockResolvedValue({ items: [], next: undefined })
    render(
      <MemoryRouter>
        <AdminProducts />
      </MemoryRouter>,
    )
    await screen.findByText('No hay productos para estos filtros')
    await user.selectOptions(screen.getByLabelText('Categoría'), 'comics')
    await user.selectOptions(screen.getByLabelText('Estado'), 'active')
    await user.click(screen.getByRole('button', { name: 'Aplicar filtros' }))
    expect(await screen.findByText('failed-precondition')).toBeInTheDocument()
    expect(screen.queryByText(/private-link/)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('No hay productos para estos filtros')).toBeInTheDocument()
    expect(listCatalog).toHaveBeenLastCalledWith(
      { category: 'comics', active: true, search: '' },
      undefined,
    )
  })
  it('retries a failed order listing and changes the status query', async () => {
    const user = userEvent.setup()
    vi.mocked(listOrders)
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValue({ items: [], next: undefined })
    render(
      <MemoryRouter>
        <AdminOrders />
      </MemoryRouter>,
    )
    await screen.findByText('No pudimos cargar los datos')
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    await screen.findByText('No hay pedidos para este estado')
    await user.selectOptions(screen.getByLabelText('Estado del pedido'), 'cancelled')
    expect(listOrders).toHaveBeenLastCalledWith('cancelled', undefined)
  })
  it('renders real empty analytics and switches to category-specific product fields', async () => {
    const user = userEvent.setup()
    vi.mocked(loadAnalytics).mockResolvedValue({
      active: 0,
      inactive: 0,
      out: 0,
      low: 0,
      statusCounts: [],
      recent: [],
      completed: [],
      truncated: false,
    })
    const dashboard = render(
      <MemoryRouter>
        <AdminDashboard />
      </MemoryRouter>,
    )
    expect(await screen.findByText('Sin ventas simuladas en este período.')).toBeInTheDocument()
    expect(screen.getByText('Todavía no hay pedidos.')).toBeInTheDocument()
    dashboard.unmount()
    render(
      <MemoryRouter>
        <AdminProductForm />
      </MemoryRouter>,
    )
    expect(screen.getByLabelText('Editorial')).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Categoría'), 'collectibles')
    expect(screen.getByLabelText('Fabricante')).toBeInTheDocument()
    expect(screen.queryByLabelText('Editorial')).not.toBeInTheDocument()
    expect(adminRequest).not.toHaveBeenCalled()
  })
})
