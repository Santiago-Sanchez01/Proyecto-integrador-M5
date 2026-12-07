import { Suspense, useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Header from '../components/layout/Header'
import Footer from '../components/layout/Footer'
import { Container } from '../components/ui/Layout'
import CartOverlay from '../components/cart/CartOverlay'
import { useWishlist } from '../contexts/wishlist-context'

export default function StoreLayout() {
  const { pathname, hash } = useLocation()
  const wishlist = useWishlist()
  const previousPath = useRef(pathname)
  const main = useRef<HTMLElement>(null)
  useEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    if (!hash) {
      document.documentElement.scrollTop = 0
      main.current?.focus({ preventScroll: true })
    }
  }, [pathname, hash])

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-vault-background focus:p-3"
      >
        Saltar al contenido
      </a>
      <Header />
      <main
        id="main-content"
        ref={main}
        tabIndex={-1}
        className="min-h-[calc(100svh-4rem)] flex-1 focus:outline-none"
      >
        <Suspense
          fallback={
            <Container className="py-12">
              <p role="status">Cargando página…</p>
            </Container>
          }
        >
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <CartOverlay />
      {wishlist.notice && (
        <div
          role="status"
          className="fixed bottom-20 right-4 z-40 max-w-[calc(100%-2rem)] rounded-md border border-vault-gold/50 bg-vault-surface px-4 py-2 text-sm shadow-xl"
        >
          {wishlist.notice}
        </div>
      )}
    </div>
  )
}
