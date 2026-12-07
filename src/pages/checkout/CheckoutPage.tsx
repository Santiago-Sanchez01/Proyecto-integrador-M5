import { useEffect, useReducer, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCart } from '../../contexts/cart-context'
import { useAuth } from '../../contexts/auth-context'
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from '../../constants/checkout'
import type { CartItem, CheckoutStep, PaymentMethod, ShippingDetails } from '../../types'
import { Breadcrumbs, Container, Feedback } from '../../components/ui/Layout'
import { Button, ButtonLink, Select } from '../../components/ui/Controls'
import OrderSummary from '../../components/store/OrderSummary'
import { calculateCheckoutTotals, checkoutShipping } from '../../utils/checkout.utils'
import { calculateCartSummary } from '../../utils/cart.utils'
import { calculateLineSubtotal } from '../../utils/money.utils'
import type { CheckoutRequest, CheckoutReview } from '../../utils/checkout-validation'
import { getCheckoutCartRevision } from '../../services/cart.service'
import {
  CheckoutError,
  checkoutMarker,
  expireCheckoutMarker,
  lookupCheckout,
  submitOrder,
  withCheckoutLock,
} from '../../services/checkout.service'
import ShippingForm from './ShippingForm'

const steps: Record<CheckoutStep, string> = {
  shipping: 'Datos de envío',
  payment: 'Pago simulado',
  review: 'Revisión del pedido',
}
type State = {
  step: CheckoutStep
  shipping?: ShippingDetails
  payment?: PaymentMethod
  items: CartItem[]
  revision: string | null
  review?: CheckoutReview
}
type Action =
  | { type: 'shipping'; shipping: ShippingDetails }
  | { type: 'review'; payment: PaymentMethod; items: CartItem[]; revision: string | null }
  | { type: 'edit'; step: 'shipping' | 'payment' }
  | { type: 'prices'; review: CheckoutReview }
function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'shipping':
      return { ...state, step: 'payment', shipping: action.shipping }
    case 'review':
      return {
        ...state,
        step: 'review',
        payment: action.payment,
        items: action.items,
        revision: action.revision,
        review: undefined,
      }
    case 'edit':
      return { ...state, step: action.step }
    case 'prices':
      return { ...state, review: action.review }
  }
}

function Flow({ uid, name }: { uid: string; name: string }) {
  const cart = useCart()
  const { retry: refreshCart } = cart
  const navigate = useNavigate()
  const [state, dispatch] = useReducer(reducer, { step: 'shipping', items: [], revision: null })
  const [attempt, setAttempt] = useState<CheckoutRequest>()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [stockChanged, setStockChanged] = useState(false)
  const [recovering, setRecovering] = useState(() => Boolean(checkoutMarker(uid)))
  const locked = useRef(false)
  const alive = useRef(true)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    alive.current = true
    let active = true
    const saved = checkoutMarker(uid)
    if (saved)
      void lookupCheckout(uid, saved)
        .then((order) => {
          if (!active) return
          if (!order) {
            expireCheckoutMarker(uid, saved)
            return
          }
          checkoutMarker(uid, null, saved)
          refreshCart()
          const query =
            order.status === 'pending'
              ? '?confirmed=1' + (order.cartCleaned ? '' : '&cart=preserved')
              : ''
          void navigate('/orders/' + order.orderId + query, { replace: true })
        })
        .catch(() => {
          if (active)
            setMessage(
              'No pudimos verificar el intento anterior. Lo revisaremos antes de enviar otra compra.',
            )
        })
        .finally(() => {
          if (active) setRecovering(false)
        })
    return () => {
      active = false
      alive.current = false
    }
  }, [uid, navigate, refreshCart])
  useEffect(() => {
    heading.current?.focus()
  }, [state.step, recovering])

  async function run(operation: () => Promise<void>) {
    if (locked.current) return
    locked.current = true
    setBusy(true)
    setMessage(null)
    try {
      await operation()
    } finally {
      locked.current = false
      if (alive.current) setBusy(false)
    }
  }
  function go(step: 'shipping' | 'payment') {
    setMessage(null)
    dispatch({ type: 'edit', step })
  }
  function review(payment: PaymentMethod) {
    const items = cart.items
    void run(async () => {
      try {
        const revision = await getCheckoutCartRevision(uid, items)
        if (alive.current) {
          if (!revision) {
            refreshCart()
            setMessage(
              'Tu carrito cambió. Verificá los productos antes de volver a revisar la compra.',
            )
            return
          }
          setStockChanged(false)
          dispatch({ type: 'review', payment, items, revision })
        }
      } catch {
        if (alive.current) setMessage('No pudimos verificar el carrito. Volvé a intentar.')
      }
    })
  }

  const items = state.items.map((item) => {
    const price = state.review?.prices[item.productId] ?? item.unitPriceInCents
    return {
      ...item,
      unitPriceInCents: price,
      subtotalInCents: calculateLineSubtotal(price, item.quantity),
    }
  })
  const subtotal = calculateCartSummary(items).subtotalInCents
  const totals = calculateCheckoutTotals(
    items,
    state.review?.shippingInCents ??
      (state.shipping ? checkoutShipping(subtotal, state.shipping.method) : 0),
  )

  function confirm(shipping: ShippingDetails, payment: PaymentMethod) {
    void run(() =>
      withCheckoutLock(uid, async () => {
        if (!alive.current) return
        const saved = checkoutMarker(uid) ?? attempt?.checkoutId
        let id = saved ?? crypto.randomUUID()
        if (saved) {
          try {
            const existing = await lookupCheckout(uid, saved)
            if (!alive.current) return
            if (existing) {
              checkoutMarker(uid, null, saved)
              refreshCart()
              const query =
                existing.status === 'pending'
                  ? '?confirmed=1' + (existing.cartCleaned ? '' : '&cart=preserved')
                  : ''
              void navigate('/orders/' + existing.orderId + query, { replace: true })
              return
            }
            if (expireCheckoutMarker(uid, saved)) id = crypto.randomUUID()
          } catch {
            if (alive.current)
              setMessage(
                'No pudimos verificar el intento anterior. Reintentá la consulta antes de volver a enviar.',
              )
            return
          }
        }
        if (!state.revision) return
        const request: CheckoutRequest =
          attempt?.checkoutId === id
            ? attempt
            : {
                checkoutId: id,
                items: items.map(({ productId, quantity }) => ({ productId, quantity })),
                shipping,
                payment: { method: payment, simulated: true },
                review: {
                  prices: Object.fromEntries(
                    items.map(({ productId, unitPriceInCents }) => [productId, unitPriceInCents]),
                  ),
                  shippingInCents: totals.shippingInCents,
                },
                cartRevision: state.revision,
                requireCurrentCart: true,
              }
        setAttempt(request)
        checkoutMarker(uid, request.checkoutId)
        try {
          const result = await submitOrder(uid, request)
          checkoutMarker(uid, null, request.checkoutId)
          if (!alive.current) return
          refreshCart()
          void navigate(
            '/orders/' +
              result.orderId +
              '?confirmed=1' +
              (result.cartCleaned ? '' : '&cart=preserved'),
            { replace: true },
          )
        } catch (error) {
          if (!alive.current) return
          const code = error instanceof CheckoutError ? error.code : 'checkout-unavailable'
          if (error instanceof CheckoutError && error.review) {
            checkoutMarker(uid, null, request.checkoutId)
            setAttempt(undefined)
            dispatch({ type: 'prices', review: error.review })
            setMessage(
              'Cambiaron los importes. Revisá los precios actualizados y confirmá nuevamente.',
            )
          } else if (
            [
              'product-unavailable',
              'insufficient-stock',
              'invalid-request',
              'profile-required',
              'cart-changed',
            ].includes(code)
          ) {
            checkoutMarker(uid, null, request.checkoutId)
            setAttempt(undefined)
            setMessage(
              ['product-unavailable', 'insufficient-stock', 'cart-changed'].includes(code)
                ? 'Cambió la disponibilidad o el stock. Volvé al carrito para actualizar tu selección.'
                : 'No pudimos validar los datos del pedido. Revisá los datos y volvé a intentar.',
            )
            if (['product-unavailable', 'insufficient-stock', 'cart-changed'].includes(code)) {
              setStockChanged(true)
              refreshCart()
            }
          } else {
            setMessage(
              code === 'checkout-conflict'
                ? 'Ya existe una orden para este intento. Revisá Mis pedidos antes de volver a comprar.'
                : 'No pudimos confirmar la respuesta. Reintentá este mismo pedido o revisá Mis pedidos.',
            )
          }
        }
      }),
    )
  }

  if (recovering || (state.step !== 'review' && ['loading', 'syncing'].includes(cart.syncStatus))) {
    return (
      <Container className="py-12">
        <p role="status">Preparando el checkout…</p>
      </Container>
    )
  }
  if (state.step !== 'review' && (cart.syncStatus === 'error' || !cart.items.length))
    return (
      <Container className="py-12">
        <Feedback
          kind={cart.error ? 'error' : 'empty'}
          title={cart.error ?? 'Tu carrito está vacío'}
        >
          <ButtonLink to="/cart">Volver al carrito</ButtonLink>
        </Feedback>
      </Container>
    )

  return (
    <Container className="pb-14 pt-5">
      <Breadcrumbs items={[{ label: 'Mi carrito', to: '/cart' }, { label: 'Finalizar compra' }]} />
      <h1 className="mb-4 text-5xl sm:text-6xl">Finalizar compra</h1>
      <ol aria-label="Pasos del checkout" className="mb-7 grid grid-cols-3 gap-2 text-sm">
        {Object.entries(steps).map(([id, label], i) => (
          <li
            key={id}
            aria-current={id === state.step ? 'step' : undefined}
            className={`rounded-md border p-2 sm:p-4 ${id === state.step ? 'border-vault-gold text-vault-gold' : 'border-vault-border text-vault-secondary'}`}
          >
            {i + 1}. {label}
          </li>
        ))}
      </ol>
      <div className="mx-auto max-w-3xl space-y-5 rounded-lg border border-vault-border bg-vault-surface p-4 sm:p-7">
        <h2 ref={heading} tabIndex={-1} className="text-4xl">
          {steps[state.step]}
        </h2>
        <p className="text-sm text-vault-secondary">Compra académica simulada, sin cobro real.</p>
        {message && (
          <p role="alert" className="rounded border border-vault-warning/50 p-3">
            {message}
          </p>
        )}
        {state.step === 'shipping' && (
          <ShippingForm
            shipping={state.shipping}
            name={name}
            onValid={(shipping) => {
              setMessage(null)
              dispatch({ type: 'shipping', shipping })
            }}
          />
        )}
        {state.step === 'payment' && (
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault()
              const value = new FormData(event.currentTarget).get('payment')
              const selected = Object.values(PAYMENT_METHODS).find((method) => method === value)
              if (selected) review(selected)
            }}
          >
            <Select
              name="payment"
              label="Método de pago simulado"
              defaultValue={state.payment ?? 'credit-card'}
            >
              {Object.values(PAYMENT_METHODS).map((method) => (
                <option key={method} value={method}>
                  {PAYMENT_METHOD_LABELS[method]}
                </option>
              ))}
            </Select>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" disabled={busy} onClick={() => go('shipping')}>
                Volver a envío
              </Button>
              <Button disabled={busy} type="submit">
                Revisar pedido
              </Button>
            </div>
          </form>
        )}
        {state.step === 'review' && state.shipping && state.payment && (
          <>
            <OrderSummary
              items={items}
              totals={totals}
              shipping={state.shipping}
              payment={{ method: state.payment, simulated: true }}
              estimate
            />
            <div className="flex flex-wrap gap-2">
              {!attempt && (
                <>
                  <Button variant="secondary" onClick={() => go('shipping')}>
                    Editar envío
                  </Button>
                  <Button variant="secondary" onClick={() => go('payment')}>
                    Editar pago
                  </Button>
                </>
              )}
              <Button
                disabled={busy || stockChanged}
                onClick={() => {
                  if (state.shipping && state.payment) confirm(state.shipping, state.payment)
                }}
              >
                {busy
                  ? 'Confirmando…'
                  : attempt
                    ? 'Reintentar mismo pedido'
                    : 'Confirmar compra simulada'}
              </Button>
              {message && (
                <ButtonLink variant="ghost" to={attempt ? '/orders' : '/cart'}>
                  {attempt ? 'Mis pedidos' : 'Volver al carrito'}
                </ButtonLink>
              )}
            </div>
          </>
        )}
      </div>
    </Container>
  )
}

export default function CheckoutPage() {
  const auth = useAuth()
  return auth.status === 'authenticated' ? (
    <Flow key={auth.user.uid} uid={auth.user.uid} name={auth.user.displayName} />
  ) : null
}
