import { useState } from 'react'
import { useAuth } from '../../contexts/auth-context'
import { Badge, Button, ButtonLink, Input } from '../../components/ui/Controls'
import { Breadcrumbs, Container } from '../../components/ui/Layout'
import EmailVerification from './EmailVerification'

export default function AccountPage() {
  const auth = useAuth()
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  if (auth.status !== 'authenticated') return null
  const { user } = auth

  async function perform(action: () => Promise<void>, editing = false) {
    setBusy(true)
    setSaved(false)
    try {
      await action()
      if (editing) setSaved(true)
    } catch {
      /* Display the translated context error. */
    } finally {
      setBusy(false)
    }
  }

  return (
    <Container className="pb-16 pt-5">
      <Breadcrumbs items={[{ label: 'Mi cuenta' }]} />
      <section className="mx-auto max-w-2xl rounded-xl border border-vault-border bg-vault-surface p-5 sm:p-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-5xl">Mi cuenta</h1>
          <Badge tone={auth.isAdmin ? 'gold' : 'neutral'}>
            {auth.isAdmin ? 'Administrador' : 'Cliente'}
          </Badge>
        </div>
        <p className="mb-6 break-all text-vault-secondary">{user.email}</p>
        <EmailVerification key={user.uid} uid={user.uid} />
        <form
          className="space-y-4"
          aria-busy={busy}
          onSubmit={(event) => {
            event.preventDefault()
            const form = new FormData(event.currentTarget)
            const displayName = String(form.get('name') ?? '').trim()
            const photoURL = String(form.get('photo') ?? '').trim() || null
            void perform(() => auth.updateProfile({ displayName, photoURL }), true)
          }}
        >
          <Input
            label="Nombre visible"
            name="name"
            defaultValue={user.displayName}
            autoComplete="name"
            maxLength={200}
            pattern=".*\S.*"
            required
          />
          <Input
            label="Foto de perfil"
            name="photo"
            type="url"
            defaultValue={user.photoURL ?? ''}
            maxLength={2048}
            pattern="https://.+"
            hint="Usá un enlace HTTPS o dejá el campo vacío."
          />
          {auth.actionError && (
            <p role="alert" className="text-vault-error">
              {auth.actionError.message}
            </p>
          )}
          {saved && (
            <p role="status" className="text-vault-success">
              Guardamos tus cambios.
            </p>
          )}
          <Button type="submit" disabled={busy}>
            {busy ? 'Procesando…' : 'Guardar cambios'}
          </Button>
        </form>
        <div className="mt-7 flex flex-wrap gap-2 border-t border-vault-border pt-5">
          <ButtonLink to="/orders" variant="secondary">
            Mis pedidos
          </ButtonLink>
          {auth.isAdmin && (
            <ButtonLink to="/admin" variant="secondary">
              Administración
            </ButtonLink>
          )}
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() => {
              void perform(auth.refreshClaims)
            }}
          >
            Actualizar permisos
          </Button>
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() => {
              void perform(auth.logout)
            }}
          >
            Cerrar sesión
          </Button>
        </div>
      </section>
    </Container>
  )
}
