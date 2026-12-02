import { lazy, Suspense, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useCart } from '../../contexts/cart-context'

const CartDrawer = lazy(() => import('./CartDrawer'))

export default function CartOverlay() {
  const cart = useCart()
  const { pathname } = useLocation()
  useEffect(() => {
    if (!cart.notice) return
    const timer = setTimeout(cart.dismissNotice, 5000)
    return () => clearTimeout(timer)
  }, [cart.notice, cart.dismissNotice])
  return (
    <>
      {cart.notice && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-40 flex max-w-[calc(100%-2rem)] items-center gap-3 rounded-md border border-vault-gold/50 bg-vault-surface px-4 py-2 shadow-xl"
        >
          <span>{cart.notice}</span>
          <button
            type="button"
            className="min-h-11 text-sm text-vault-gold"
            onClick={cart.dismissNotice}
          >
            Cerrar
          </button>
        </div>
      )}
      {cart.drawerOpen && (
        <Suspense fallback={null}>
          <CartDrawer key={pathname} onDismiss={cart.closeDrawer} />
        </Suspense>
      )}
    </>
  )
}
