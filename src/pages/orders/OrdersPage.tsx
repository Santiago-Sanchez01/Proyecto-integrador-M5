import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/auth-context'
import { Breadcrumbs, Container, Feedback } from '../../components/ui/Layout'
import { Badge, Button, ButtonLink } from '../../components/ui/Controls'
import { ORDER_STATUS_LABELS } from '../../constants/orders'
import { useRequest } from '../../hooks/useRequest'
import { listMyOrders } from '../../services/order.service'
import { formatDateTime } from '../../utils/date.utils'
import { formatPrice } from '../../utils/money.utils'

export default function OrdersPage() {
  const auth = useAuth()
  const uid = auth.user?.uid ?? ''
  const list = useCallback(() => (uid ? listMyOrders() : Promise.resolve([])), [uid])
  const { state, retry } = useRequest(uid, list)
  const orders = state.status === 'ready' ? state.data.filter(({ userId }) => userId === uid) : []
  return (
    <Container className="space-y-5 pb-14 pt-5">
      <Breadcrumbs items={[{ label: 'Mis pedidos' }]} />
      <h1 className="text-5xl sm:text-6xl">Mis pedidos</h1>
      {state.status === 'loading' && <p role="status">Cargando pedidos…</p>}
      {state.status === 'error' && (
        <Feedback kind="error" title="No pudimos cargar tus pedidos">
          <Button onClick={retry}>Reintentar</Button>
        </Feedback>
      )}
      {state.status === 'ready' && !orders.length && (
        <Feedback kind="empty" title="Todavía no tenés pedidos">
          <ButtonLink to="/shop">Explorar catálogo</ButtonLink>
        </Feedback>
      )}
      {orders.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {orders.map((order) => (
            <li
              key={order.id}
              className="space-y-3 rounded-lg border border-vault-border bg-vault-surface p-4"
            >
              <Badge tone="gold">{ORDER_STATUS_LABELS[order.status]}</Badge>
              <p className="break-all font-semibold">Pedido {order.id}</p>
              <p className="text-sm text-vault-secondary">{formatDateTime(order.createdAt)}</p>
              <p>
                {order.items.reduce((sum, item) => sum + item.quantity, 0)} unidades ·{' '}
                {formatPrice(order.totalInCents)}
              </p>
              <Link
                className="inline-flex min-h-11 items-center text-vault-gold hover:underline"
                to={'/orders/' + encodeURIComponent(order.id)}
              >
                Ver detalle
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Container>
  )
}
