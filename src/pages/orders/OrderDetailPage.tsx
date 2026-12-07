import { useCallback } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../contexts/auth-context'
import { Breadcrumbs, Container, Feedback } from '../../components/ui/Layout'
import { Badge, Button, ButtonLink } from '../../components/ui/Controls'
import OrderSummary from '../../components/store/OrderSummary'
import { ORDER_STATUS_LABELS } from '../../constants/orders'
import { getOrder } from '../../services/order.service'
import { DataServiceError } from '../../data/firestore'
import { useRequest } from '../../hooks/useRequest'
import { formatDateTime } from '../../utils/date.utils'
import { formatPrice } from '../../utils/money.utils'

export default function OrderDetailPage() {
  const { id = '' } = useParams()
  const [search] = useSearchParams()
  const uid = useAuth().user?.uid ?? ''
  const load = useCallback(() => (uid && id ? getOrder(id) : Promise.resolve(null)), [id, uid])
  const { state, retry } = useRequest(uid + ':' + id, load)
  const order = state.status === 'ready' && state.data?.userId === uid ? state.data : null
  const denied =
    state.status === 'error' &&
    state.error instanceof DataServiceError &&
    ['permission-denied', 'invalid-id'].includes(state.error.code)
  const confirmed = search.get('confirmed') === '1' && order?.status === 'pending'
  return (
    <Container className="space-y-5 pb-14 pt-5">
      <Breadcrumbs items={[{ label: 'Mis pedidos', to: '/orders' }, { label: 'Detalle' }]} />
      <h1 className="text-5xl sm:text-6xl">
        {confirmed ? 'Compra simulada confirmada' : 'Detalle del pedido'}
      </h1>
      {state.status === 'loading' && <p role="status">Cargando pedido…</p>}
      {(denied || (state.status === 'ready' && !order)) && (
        <Feedback kind="empty" title="Pedido no disponible">
          <ButtonLink to="/orders">Volver a mis pedidos</ButtonLink>
        </Feedback>
      )}
      {state.status === 'error' && !denied && (
        <Feedback kind="error" title="No pudimos cargar el pedido">
          <Button onClick={retry}>Reintentar</Button>
        </Feedback>
      )}
      {order && (
        <div className="mx-auto max-w-3xl space-y-5 rounded-lg border border-vault-border bg-vault-surface p-4 sm:p-7">
          <Badge tone="gold">{ORDER_STATUS_LABELS[order.status]}</Badge>
          <p className="break-all font-semibold">Pedido {order.id}</p>
          <p className="text-vault-secondary">
            {formatDateTime(order.createdAt)} · {formatPrice(order.totalInCents)}
          </p>
          {confirmed && (
            <>
              <p role="status">Registramos tu pedido académico. No se realizó un cobro.</p>
              {search.get('cart') === 'preserved' && (
                <p>
                  Conservamos tu carrito porque su contenido pudo haber cambiado. Podés revisarlo
                  antes de otra compra.
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <ButtonLink to={'/orders/' + order.id} variant="secondary">
                  Ver detalle
                </ButtonLink>
                <ButtonLink to="/shop">Continuar comprando</ButtonLink>
              </div>
            </>
          )}
          <OrderSummary
            items={order.items}
            totals={order}
            shipping={order.shipping}
            payment={order.payment}
          />
          <section>
            <h2 className="mb-3 text-3xl">Historial de estados</h2>
            <ol className="divide-y divide-vault-border">
              {order.statusHistory.map(({ status, changedAt }) => (
                <li key={status} className="flex flex-wrap justify-between gap-2 py-3">
                  <span>{ORDER_STATUS_LABELS[status]}</span>
                  <time dateTime={changedAt.toISOString()} className="text-vault-secondary">
                    {formatDateTime(changedAt)}
                  </time>
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}
    </Container>
  )
}
