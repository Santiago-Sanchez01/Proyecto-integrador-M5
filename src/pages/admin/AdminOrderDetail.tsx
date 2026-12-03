import { useCallback, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Button, Badge, ButtonLink } from '../../components/ui/Controls'
import { Feedback } from '../../components/ui/Layout'
import OrderSummary from '../../components/store/OrderSummary'
import { ORDER_STATUS_LABELS, ORDER_STATUSES } from '../../constants/orders'
import { getAdminOrder } from '../../services/admin-data'
import { adminRequest } from '../../services/admin-api'
import type { OrderStatus } from '../../types'
import { useRequest } from '../../hooks/useRequest'
import { canTransitionOrderStatus } from '../../utils/order.utils'
import { formatDateTime } from '../../utils/date.utils'
import { AdminError, AdminLoading } from './AdminState'

export default function AdminOrderDetail() {
  const { id = '' } = useParams()
  const fetcher = useCallback(() => getAdminOrder(id), [id])
  const { state, retry } = useRequest(id, fetcher)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const [saved, setSaved] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement | null>(null)
  async function apply(status: OrderStatus) {
    if (busy) return
    setBusy(true)
    setError(false)
    setSaved(false)
    dialog.current?.close()
    try {
      await adminRequest('order-status', { orderId: id, status }, 'PATCH')
      setSaved(true)
      retry()
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }
  if (state.status === 'loading') return <AdminLoading />
  if (state.status === 'error') return <AdminError retry={retry} />
  if (!state.data) return <Feedback kind="empty" title="Pedido inexistente" />
  const order = state.data
  const allowed = Object.values(ORDER_STATUSES).filter((status) =>
    canTransitionOrderStatus(order.status, status),
  )
  return (
    <section className="space-y-4">
      <h1 className="text-5xl">Detalle del pedido</h1>
      <p className="break-all">#{order.id}</p>
      <p className="text-sm text-vault-secondary">
        {order.customer.displayName} · {formatDateTime(order.createdAt)}
      </p>
      <Badge tone="gold">{ORDER_STATUS_LABELS[order.status]}</Badge>
      {saved && <p role="status">Estado actualizado.</p>}
      {error && (
        <p role="alert">No pudimos confirmar el cambio. Actualizá el pedido antes de reintentar.</p>
      )}
      <div className="flex flex-wrap gap-2">
        {allowed.map((status) => (
          <Button
            disabled={busy || error}
            key={status}
            variant={status === 'cancelled' ? 'secondary' : 'primary'}
            onClick={(event) => {
              if (status === 'cancelled') {
                trigger.current = event.currentTarget
                dialog.current?.showModal()
              } else void apply(status)
            }}
          >
            {status === 'cancelled'
              ? 'Cancelar pedido'
              : status === 'processing'
                ? 'Pasar a En proceso'
                : 'Completar pedido'}
          </Button>
        ))}
        {error && (
          <Button
            onClick={() => {
              setError(false)
              retry()
            }}
          >
            Actualizar pedido
          </Button>
        )}
        <ButtonLink variant="ghost" to="/admin/orders">
          Volver a pedidos
        </ButtonLink>
      </div>
      <dialog
        ref={dialog}
        aria-labelledby="cancel-order-title"
        onClose={() => trigger.current?.focus()}
        className="w-[calc(100%-2rem)] max-w-md space-y-4 rounded-lg border border-vault-border bg-vault-surface p-5 text-vault-text backdrop:bg-black/70"
      >
        <h2 id="cancel-order-title" className="text-3xl">
          Cancelar pedido
        </h2>
        <p>La cancelación es definitiva y devuelve al stock las unidades de este pedido.</p>
        <div className="flex flex-wrap gap-2">
          <Button autoFocus variant="secondary" onClick={() => dialog.current?.close()}>
            Conservar pedido
          </Button>
          <Button disabled={busy} onClick={() => void apply('cancelled')}>
            Confirmar cancelación
          </Button>
        </div>
      </dialog>
      <div className="space-y-4 rounded border border-vault-border bg-vault-surface p-4">
        <OrderSummary
          items={order.items}
          totals={order}
          shipping={order.shipping}
          payment={order.payment}
        />
        <h2 className="text-3xl">Historial de estados</h2>
        <ol className="space-y-2">
          {order.statusHistory.map((step, i) => (
            <li key={step.status} className="border-l-2 border-vault-gold pl-3">
              {i > 0 && (
                <>
                  {ORDER_STATUS_LABELS[step.previousStatus ?? order.statusHistory[i - 1].status]}{' '}
                  →{' '}
                </>
              )}
              {ORDER_STATUS_LABELS[step.status]}
              <p className="break-all text-sm text-vault-secondary">
                {formatDateTime(step.changedAt)} · UID {step.changedBy}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
