import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/auth-context'
import { Container, Feedback } from '../components/ui/Layout'
import { Button, ButtonLink } from '../components/ui/Controls'
import { safeReturnPath } from './return-path'

function AuthLoading() {
  return (
    <Container className="py-12">
      <p role="status" className="text-vault-secondary">
        Comprobando tu sesión…
      </p>
    </Container>
  )
}

export function ProfileError() {
  const { error, actionError, retryProfile, logout } = useAuth()
  return (
    <Container className="py-12">
      <Feedback kind="error" title="No pudimos verificar tu cuenta">
        {error && <p className="mb-4">{error.message}</p>}
        {actionError && <p className="mb-4">{actionError.message}</p>}
        <div className="flex flex-wrap justify-center gap-2">
          <Button onClick={retryProfile}>Reintentar</Button>
          <Button
            variant="secondary"
            onClick={() => {
              void logout().catch(() => undefined)
            }}
          >
            Cerrar sesión
          </Button>
        </div>
      </Feedback>
    </Container>
  )
}

export function ProtectedRoute() {
  const auth = useAuth()
  const { pathname, search, hash } = useLocation()
  if (auth.status === 'loading') return <AuthLoading />
  if (auth.status === 'error') return <ProfileError />
  if (auth.status !== 'authenticated')
    return (
      <Navigate to="/login" state={{ from: safeReturnPath(pathname + search + hash) }} replace />
    )
  return <Outlet />
}

export function GuestRoute() {
  const auth = useAuth()
  const location = useLocation()
  if (auth.status === 'loading') return <AuthLoading />
  if (auth.status === 'error') return <ProfileError />
  if (auth.status === 'authenticated')
    return <Navigate to={safeReturnPath(location.state?.from)} replace />
  return <Outlet />
}

export function AdminRoute() {
  const auth = useAuth()
  if (!auth.isAdmin)
    return (
      <Container className="py-12">
        <Feedback kind="error" title="No tenés permiso para acceder">
          <ButtonLink to="/account" variant="secondary">
            Volver a mi cuenta
          </ButtonLink>
        </Feedback>
      </Container>
    )
  return <Outlet />
}
