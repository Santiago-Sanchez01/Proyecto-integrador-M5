import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Button, ButtonLink, Input, Select } from '../../components/ui/Controls'
import { Feedback } from '../../components/ui/Layout'
import { CATEGORY_LABELS, PRODUCT_CATEGORIES } from '../../constants/categories'
import { ORDER_STATUSES, ORDER_STATUS_LABELS } from '../../constants/orders'
import { useRequest } from '../../hooks/useRequest'
import { listCatalog, listOrders } from '../../services/admin-data'
import type { AdminCursor, AdminProductFilter } from '../../services/admin-data'
import type { OrderStatus } from '../../types'
import { formatDateTime } from '../../utils/date.utils'
import { formatPrice } from '../../utils/money.utils'
import { AdminError, AdminLoading } from './AdminState'

const cell = 'px-3 py-2 text-left'
const table = 'w-full min-w-[34rem] divide-y divide-vault-border text-sm'
const link = 'inline-flex min-h-11 items-center text-vault-gold hover:underline'
function Pager({
  number,
  back,
  forward,
}: {
  number: number
  back?: () => void
  forward?: () => void
}) {
  return (
    <nav aria-label="Paginación" className="flex flex-wrap items-center gap-2">
      <Button variant="secondary" disabled={!back} onClick={back}>
        Anterior
      </Button>
      <span aria-live="polite">Página {number}</span>
      <Button variant="secondary" disabled={!forward} onClick={forward}>
        Siguiente
      </Button>
    </nav>
  )
}
function usePager() {
  const [trail, setTrail] = useState<AdminCursor[]>([])
  return {
    index: trail.length,
    cursor: trail[trail.length - 1],
    reset: () => setTrail([]),
    back: trail.length ? () => setTrail((old) => old.slice(0, -1)) : undefined,
    forward: (cursor: AdminCursor) => setTrail((old) => [...old, cursor]),
  }
}

export function AdminProducts() {
  const [filter, setFilter] = useState<AdminProductFilter>({ search: '' })
  const pager = usePager()
  const fetcher = useCallback(() => listCatalog(filter, pager.cursor), [filter, pager.cursor])
  const { state, retry } = useRequest(JSON.stringify([filter, pager.index]), fetcher)
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-5xl">Productos</h1>
        <ButtonLink to="/admin/products/new">Nuevo producto</ButtonLink>
      </div>
      <form
        className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_auto]"
        onReset={() => {
          setFilter({ search: '' })
          pager.reset()
        }}
        onSubmit={(event) => {
          event.preventDefault()
          const value = new FormData(event.currentTarget)
          const category = Object.values(PRODUCT_CATEGORIES).find(
            (category) => category === value.get('category'),
          )
          const state = value.get('active')
          setFilter({
            category,
            active: state === 'all' ? undefined : state === 'active',
            search: String(value.get('search') ?? ''),
          })
          pager.reset()
        }}
      >
        <Input name="search" type="search" label="Buscar por inicio del nombre" maxLength={200} />
        <Select label="Categoría" name="category">
          <option value="">Todas</option>
          {Object.entries(CATEGORY_LABELS).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </Select>
        <Select label="Estado" name="active">
          <option value="all">Todos</option>
          <option value="active">Activo</option>
          <option value="inactive">Inactivo</option>
        </Select>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="secondary">
            Aplicar filtros
          </Button>
          <Button type="reset" variant="ghost">
            Limpiar filtros
          </Button>
        </div>
      </form>
      {state.status === 'loading' && <AdminLoading />}
      {state.status === 'error' && <AdminError retry={retry} error={state.error} />}
      {state.status === 'ready' && (
        <>
          {!state.data.items.length ? (
            <Feedback kind="empty" title="No hay productos para estos filtros" />
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-label="Tabla de productos"
              className="relative max-w-full overflow-x-auto rounded border border-vault-border"
            >
              <table className={table}>
                <thead className="bg-vault-surface">
                  <tr>
                    {['Producto', 'Categoría', 'Precio', 'Stock', 'Estado', 'Acción'].map(
                      (text) => (
                        <th scope="col" className={cell} key={text}>
                          {text}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-vault-border">
                  {state.data.items.map((p) => (
                    <tr key={p.id}>
                      <th scope="row" className={cell}>
                        {p.name}
                        {p.featured && <span className="ml-2 text-vault-gold">Destacado</span>}
                      </th>
                      <td className={cell}>{CATEGORY_LABELS[p.category]}</td>
                      <td className={cell}>{formatPrice(p.priceInCents)}</td>
                      <td className={cell}>{p.stock}</td>
                      <td className={cell}>
                        <Badge tone={p.active ? 'gold' : 'neutral'}>
                          {p.active ? 'Activo' : 'Inactivo'}
                        </Badge>
                      </td>
                      <td className={cell}>
                        <Link
                          className={link}
                          to={'/admin/products/' + encodeURIComponent(p.id) + '/edit'}
                        >
                          Editar <span className="sr-only">{p.name}</span>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pager
            number={pager.index + 1}
            back={pager.back}
            forward={
              state.data.next
                ? () => {
                    if (state.data.next) pager.forward(state.data.next)
                  }
                : undefined
            }
          />
        </>
      )}
    </section>
  )
}
export function AdminOrders() {
  const [filter, setFilter] = useState<OrderStatus>()
  const pager = usePager()
  const fetcher = useCallback(() => listOrders(filter, pager.cursor), [filter, pager.cursor])
  const { state, retry } = useRequest((filter ?? 'all') + pager.index, fetcher)
  return (
    <section className="space-y-4">
      <h1 className="text-5xl">Pedidos</h1>
      <div className="max-w-sm">
        <Select
          label="Estado del pedido"
          value={filter ?? ''}
          onChange={(event) => {
            setFilter(Object.values(ORDER_STATUSES).find((status) => status === event.target.value))
            pager.reset()
          }}
        >
          <option value="">Todos</option>
          {Object.entries(ORDER_STATUS_LABELS).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </Select>
      </div>
      {state.status === 'loading' && <AdminLoading />}
      {state.status === 'error' && <AdminError retry={retry} error={state.error} />}
      {state.status === 'ready' && (
        <>
          {!state.data.items.length ? (
            <Feedback kind="empty" title="No hay pedidos para este estado" />
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-label="Tabla de pedidos"
              className="relative max-w-full overflow-x-auto rounded border border-vault-border"
            >
              <table className={table}>
                <thead className="bg-vault-surface">
                  <tr>
                    {['Pedido', 'Fecha', 'Cliente', 'Total simulado', 'Estado'].map((text) => (
                      <th scope="col" className={cell} key={text}>
                        {text}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-vault-border">
                  {state.data.items.map((order) => (
                    <tr key={order.id}>
                      <th scope="row" className={cell}>
                        <Link
                          className={link}
                          to={'/admin/orders/' + encodeURIComponent(order.id)}
                          title={order.id}
                        >
                          #{order.id.slice(0, 10)}
                        </Link>
                      </th>
                      <td className={cell}>{formatDateTime(order.createdAt)}</td>
                      <td className={cell}>{order.customer.displayName}</td>
                      <td className={cell}>{formatPrice(order.totalInCents)}</td>
                      <td className={cell}>
                        <Badge>{ORDER_STATUS_LABELS[order.status]}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pager
            number={pager.index + 1}
            back={pager.back}
            forward={
              state.data.next
                ? () => {
                    if (state.data.next) pager.forward(state.data.next)
                  }
                : undefined
            }
          />
        </>
      )}
    </section>
  )
}
