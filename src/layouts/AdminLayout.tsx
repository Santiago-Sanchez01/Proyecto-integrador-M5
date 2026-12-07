import { Suspense, useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Button, ButtonLink } from '../components/ui/Controls'
import { Breadcrumbs } from '../components/ui/Layout'
import { useAuth } from '../contexts/auth-context'

export default function AdminLayout() {
  const auth = useAuth()
  const path = useLocation().pathname
  const previous = useRef(path)
  const main = useRef<HTMLElement>(null)
  useEffect(() => {
    if (previous.current === path) return
    previous.current = path
    main.current?.focus()
  }, [path])
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
  const isProducts = path.startsWith('/admin/products')
  const isOrders = path.startsWith('/admin/orders')
  const section = isProducts
    ? { label: 'Productos', to: '/admin/products' }
    : isOrders
      ? { label: 'Pedidos', to: '/admin/orders' }
      : null
  return (
    <div className="mx-auto grid min-h-screen max-w-vault gap-6 p-4 md:grid-cols-[13rem_minmax(0,1fr)] md:p-8">
      <a href="#admin-content" className="sr-only focus:not-sr-only">
        Saltar al contenido
      </a>
      <aside className="rounded-lg border border-vault-border bg-vault-surface p-4 md:sticky md:top-6 md:self-start">
        <p className="font-display text-3xl text-vault-gold">COMIC VAULT</p>
        <p className="break-words text-sm text-vault-secondary">{auth.user?.displayName}</p>
        <nav aria-label="Administración" className="my-3 flex flex-wrap gap-1 md:flex-col">
          {[
            ['/admin', 'Resumen'],
            ['/admin/products', 'Productos'],
            ['/admin/orders', 'Pedidos'],
          ].map(([to, label]) => (
            <NavLink
              key={to}
              end={to === '/admin'}
              to={to}
              className={({ isActive }) =>
                'inline-flex min-h-11 items-center rounded px-3 ' +
                (isActive ? 'bg-vault-elevated text-vault-gold' : 'hover:bg-vault-background')
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="flex flex-wrap gap-2">
          <ButtonLink variant="secondary" to="/">
            Ir a la tienda
          </ButtonLink>
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() => {
              setBusy(true)
              setError(false)
              void auth
                .logout()
                .catch(() => setError(true))
                .finally(() => setBusy(false))
            }}
          >
            Cerrar sesión
          </Button>
        </div>
        {error && <p role="alert">No pudimos cerrar la sesión.</p>}
      </aside>
      <main id="admin-content" ref={main} tabIndex={-1} className="min-w-0">
        <Breadcrumbs
          items={[
            { label: 'Administración', to: '/admin' },
            ...(section ? [section] : []),
            ...(path.endsWith('/new')
              ? [{ label: 'Nuevo' }]
              : path.endsWith('/edit')
                ? [{ label: 'Edición' }]
                : isOrders && path !== '/admin/orders'
                  ? [{ label: 'Detalle' }]
                  : []),
          ]}
        />
        <Suspense fallback={<p role="status">Cargando administración…</p>}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  )
}
