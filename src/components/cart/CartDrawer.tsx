import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { X } from 'lucide-react'
import { useCart } from '../../contexts/cart-context'
import { formatPrice } from '../../utils/money.utils'
import { Button } from '../ui/Controls'
import CartContents from './CartContents'

export default function CartDrawer({ onDismiss }: { onDismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const close = useRef<HTMLButtonElement>(null)
  const cart = useCart()
  useEffect(() => {
    const panel = dialog.current
    if (!panel) return
    const focus = document.activeElement
    const previous = document.body.style.overflow
    panel.showModal()
    close.current?.focus()
    document.body.style.overflow = 'hidden'
    return () => {
      if (panel.open) panel.close()
      document.body.style.overflow = previous
      if (focus instanceof HTMLElement && focus.isConnected) focus.focus()
    }
  }, [])
  return (
    <dialog
      ref={dialog}
      aria-labelledby="cart-drawer-title"
      onCancel={(event) => {
        event.preventDefault()
        onDismiss()
      }}
      className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-dvh w-full max-w-md border-l border-vault-border bg-vault-background p-0 text-vault-text backdrop:bg-black/70"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-vault-border px-5 py-4">
          <h2 id="cart-drawer-title" className="text-4xl">
            Mi carrito
          </h2>
          <button
            ref={close}
            type="button"
            aria-label="Cerrar carrito"
            onClick={onDismiss}
            className="grid size-11 place-items-center rounded border border-vault-border hover:text-vault-gold"
          >
            <X aria-hidden />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <CartContents onExplore={onDismiss} onProduct={onDismiss} />
        </div>
        <div className="space-y-3 border-t border-vault-border bg-vault-surface p-5">
          <p className="flex justify-between gap-2">
            <span>Subtotal estimado</span>
            <strong>{formatPrice(cart.summary.subtotalInCents)}</strong>
          </p>
          {cart.items.length > 0 && cart.canEdit && (
            <Link
              to="/checkout"
              onClick={onDismiss}
              className="flex min-h-11 items-center justify-center rounded-md border border-vault-gold px-4 font-semibold text-vault-gold"
            >
              Finalizar compra
            </Link>
          )}
          <Link
            to="/cart"
            onClick={onDismiss}
            className="flex min-h-11 items-center justify-center rounded-md bg-vault-gold px-4 font-semibold text-vault-background hover:bg-vault-gold-hover"
          >
            Ver carrito completo
          </Link>
          <Button className="w-full" variant="ghost" onClick={onDismiss}>
            Seguir explorando
          </Button>
        </div>
      </div>
    </dialog>
  )
}
