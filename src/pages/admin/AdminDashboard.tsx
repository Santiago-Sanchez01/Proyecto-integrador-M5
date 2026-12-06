import { Link } from 'react-router-dom'
import { loadAnalytics } from '../../services/admin-data'
import { useRequest } from '../../hooks/useRequest'
import { completedAnalytics } from '../../utils/admin-analytics'
import { formatPrice } from '../../utils/money.utils'
import { ORDER_STATUS_LABELS } from '../../constants/orders'
import { AdminError, AdminLoading } from './AdminState'

const panel = 'space-y-3 rounded-lg border border-vault-border bg-vault-surface p-4'
export default function AdminDashboard() {
  const { state, retry } = useRequest('dashboard', loadAnalytics)
  return (
    <section className="space-y-4">
      <h1 className="text-5xl">Administración</h1>
      {state.status === 'loading' && <AdminLoading />}
      {state.status === 'error' && <AdminError retry={retry} error={state.error} />}
      {state.status === 'ready' &&
        (() => {
          const data = state.data
          const sales = completedAnalytics(data.completed)
          const dailyMaximum = Math.max(1, ...sales.days.map(([, total]) => total))
          const kpis: [string, number | string][] = [
            ['Productos activos', data.active],
            ['Productos inactivos', data.inactive],
            ['Sin stock', data.out],
            ['Stock bajo · 1 a 5', data.low],
            ['Pedidos', data.statusCounts.reduce((n, row) => n + row.count, 0)],
            ['Ventas simuladas · 30 días', formatPrice(sales.total)],
          ]
          return (
            <>
              <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {kpis.map(([label, value]) => (
                  <div key={label} className={panel}>
                    <dt className="text-sm text-vault-secondary">{label}</dt>
                    <dd className="text-2xl text-vault-gold">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="grid gap-3 lg:grid-cols-2">
                <section className={panel}>
                  <h2 className="text-3xl">Pedidos por estado</h2>
                  <dl className="grid grid-cols-2 gap-2">
                    {data.statusCounts.map((row) => (
                      <div key={row.status}>
                        <dt>{ORDER_STATUS_LABELS[row.status]}</dt>
                        <dd className="text-vault-gold">{row.count}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
                <section className={panel}>
                  <h2 className="text-3xl">Pedidos recientes</h2>
                  {data.recent.length ? (
                    <ul>
                      {data.recent.map((order) => (
                        <li key={order.id}>
                          <Link
                            className="inline-flex min-h-11 items-center text-vault-gold hover:underline"
                            to={'/admin/orders/' + encodeURIComponent(order.id)}
                          >
                            #{order.id.slice(0, 10)} · {ORDER_STATUS_LABELS[order.status]}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>Todavía no hay pedidos.</p>
                  )}
                </section>
                <section className={panel}>
                  <h2 className="text-3xl">Evolución de ventas simuladas</h2>
                  <p className="text-sm text-vault-secondary">
                    Pedidos completados, por fecha del pedido, últimos 30 días.
                  </p>
                  {data.truncated && (
                    <p role="status">
                      Totales parciales de los 400 pedidos completados más recientes.
                    </p>
                  )}
                  {sales.days.length ? (
                    <ul className="space-y-2">
                      {sales.days.map(([day, total]) => (
                        <li key={day} className="space-y-1">
                          <div className="flex flex-wrap justify-between gap-2">
                            <time dateTime={day}>{day}</time>
                            <span>{formatPrice(total)}</span>
                          </div>
                          <div aria-hidden="true" className="h-2 rounded bg-vault-background">
                            <div
                              className="h-full rounded bg-vault-gold"
                              style={{ width: `${(total / dailyMaximum) * 100}%` }}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>Sin ventas simuladas en este período.</p>
                  )}
                </section>
                <section className={panel}>
                  <h2 className="text-3xl">Más vendidos</h2>
                  {sales.top.length ? (
                    <ol className="list-decimal pl-6">
                      {sales.top.map(({ name, quantity }, index) => (
                        <li key={index}>
                          {name} · {quantity} u.
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p>Sin productos vendidos en el período.</p>
                  )}
                </section>
              </div>
            </>
          )
        })()}
    </section>
  )
}
