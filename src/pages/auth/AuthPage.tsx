import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../contexts/auth-context'
import { Button, Input, PasswordInput } from '../../components/ui/Controls'
import { Breadcrumbs, Container } from '../../components/ui/Layout'

type Mode = 'login' | 'register' | 'reset'
const titles: Record<Mode, string> = {
  login: 'Iniciar sesión',
  register: 'Creá tu cuenta',
  reset: 'Recuperá tu contraseña',
}

export default function AuthPage({ mode }: { mode: Mode }) {
  const [busy, setBusy] = useState<'form' | 'google' | null>(null)
  const [sent, setSent] = useState(false)
  const { login, register, loginWithGoogle, resetPassword, actionError, clearError } = useAuth()
  useEffect(() => {
    clearError()
  }, [mode, clearError])
  const location = useLocation()
  const urlState = location.state
  async function process(source: 'form' | 'google', operation: () => Promise<void>) {
    if (busy) return
    setBusy(source)
    try {
      await operation()
    } catch {
      // AuthProvider translates the error and exposes it to the form.
    } finally {
      setBusy(null)
    }
  }

  return (
    <Container className="pb-16 pt-5">
      <Breadcrumbs items={[{ label: titles[mode] }]} />
      <section className="mx-auto max-w-lg rounded-xl border border-vault-border bg-vault-surface p-5 sm:p-10">
        <p className="mb-2 text-xs font-bold uppercase tracking-[.22em] text-vault-gold">
          Mi cuenta
        </p>
        <h1 className="mb-6 text-5xl tracking-wide">{titles[mode]}</h1>
        {sent ? (
          <div role="status" className="space-y-4">
            <p>
              Si el correo está asociado a una cuenta, vas a recibir un enlace para recuperar tu
              contraseña.
            </p>
            <Link
              className="inline-flex min-h-11 items-center text-vault-gold"
              state={urlState}
              to="/login"
            >
              Volver a iniciar sesión
            </Link>
          </div>
        ) : (
          <>
            <form
              className="space-y-4"
              aria-busy={busy !== null}
              onSubmit={(event) => {
                event.preventDefault()
                const form = new FormData(event.currentTarget)
                const email = String(form.get('email') ?? '').trim()
                const password = String(form.get('password') ?? '')
                const displayName = String(form.get('name') ?? '').trim()
                void process('form', async () => {
                  if (mode === 'reset') {
                    await resetPassword({ email })
                    setSent(true)
                  } else if (mode === 'register') await register({ email, password, displayName })
                  else await login({ email, password })
                })
              }}
            >
              {mode === 'register' && (
                <Input
                  label="Nombre"
                  name="name"
                  autoComplete="name"
                  maxLength={200}
                  pattern=".*\S.*"
                  required
                />
              )}
              <Input
                label="Correo electrónico"
                name="email"
                type="email"
                autoComplete="email"
                maxLength={320}
                required
              />
              {mode !== 'reset' && (
                <PasswordInput
                  label="Contraseña"
                  name="password"
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  minLength={mode === 'register' ? 6 : undefined}
                  hint={mode === 'register' ? 'Usá al menos 6 caracteres.' : undefined}
                  required
                />
              )}
              {actionError && (
                <p role="alert" className="text-vault-error">
                  {actionError.message}
                </p>
              )}
              <Button type="submit" className="w-full" disabled={busy !== null}>
                {busy === 'form'
                  ? 'Enviando…'
                  : mode === 'reset'
                    ? 'Enviar enlace'
                    : mode === 'register'
                      ? 'Crear cuenta'
                      : 'Ingresar'}
              </Button>
            </form>
            {mode !== 'reset' && (
              <Button
                variant="secondary"
                className="mt-3 w-full"
                disabled={busy !== null}
                onClick={() => {
                  void process('google', loginWithGoogle)
                }}
              >
                {busy === 'google' ? 'Abriendo Google…' : 'Continuar con Google'}
              </Button>
            )}
            <div className="mt-4 flex flex-wrap gap-x-5 text-sm text-vault-gold">
              {mode === 'login' ? (
                <>
                  <Link
                    className="inline-flex min-h-11 items-center"
                    to="/register"
                    state={urlState}
                  >
                    Crear cuenta
                  </Link>
                  <Link
                    className="inline-flex min-h-11 items-center"
                    to="/forgot-password"
                    state={urlState}
                  >
                    Olvidé mi contraseña
                  </Link>
                </>
              ) : (
                <Link className="inline-flex min-h-11 items-center" to="/login" state={urlState}>
                  Volver a iniciar sesión
                </Link>
              )}
            </div>
          </>
        )}
      </section>
    </Container>
  )
}
