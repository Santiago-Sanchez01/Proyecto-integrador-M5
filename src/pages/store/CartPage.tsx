import { useRef } from 'react'
import { useCart } from '../../contexts/cart-context'
import { formatPrice } from '../../utils/money.utils'
import { MAX_CART_LINES } from '../../constants/cart'
import { Button, ButtonLink } from '../../components/ui/Controls'
import { Breadcrumbs, Container } from '../../components/ui/Layout'
import CartContents from '../../components/cart/CartContents'

export default function CartPage() {
  const cart = useCart()
  const confirm = useRef<HTMLDialogElement>(null)
  return (
    <Container className="pb-16 pt-5">
      <Breadcrumbs items={[{ label: 'Mi carrito' }]} />
      <h1 className="mb-6 text-5xl sm:text-7xl">Mi carrito</h1>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <section aria-label="Productos del carrito">
          <CartContents />
          {cart.items.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              <ButtonLink to="/shop" variant="secondary">
                Continuar comprando
              </ButtonLink>
              <Button
                variant="ghost"
                disabled={!cart.canEdit}
                onClick={() => confirm.current?.showModal()}
              >
                Vaciar carrito
              </Button>
            </div>
          )}
        </section>
        <aside className="space-y-4 rounded-lg border border-vault-border bg-vault-surface p-5">
          <h2 className="text-4xl">Resumen</h2>
          <p className="text-sm text-vault-secondary">
            {cart.summary.totalItems} unidades · {cart.summary.distinctItems} de {MAX_CART_LINES}{' '}
            productos distintos
          </p>
          <p className="flex justify-between gap-2 border-t border-vault-border pt-4">
            <span>Subtotal estimado</span>
            <strong>{formatPrice(cart.summary.subtotalInCents)}</strong>
          </p>
          {cart.items.length && cart.canEdit ? (
            <ButtonLink to="/checkout">Finalizar compra</ButtonLink>
          ) : (
            <Button disabled className="w-full">
              Finalizar compra
            </Button>
          )}
          <p className="text-sm text-vault-secondary">
            Compra académica simulada. El carrito no reserva stock.
          </p>
        </aside>
      </div>
      <dialog
        ref={confirm}
        aria-labelledby="clear-cart-title"
        className="m-auto max-w-[calc(100%-2rem)] rounded-md border border-vault-border bg-vault-surface p-5 text-vault-text backdrop:bg-black/70"
      >
        <h2 id="clear-cart-title" className="text-3xl">
          ¿Vaciar el carrito?
        </h2>
        <p className="my-3 text-vault-secondary">Se eliminarán todos los productos del carrito.</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => confirm.current?.close()}>
            Cancelar
          </Button>
          <Button
            onClick={() => {
              cart.clearCart()
              confirm.current?.close()
            }}
          >
            Sí, vaciar
          </Button>
        </div>
      </dialog>
    </Container>
  )
}
