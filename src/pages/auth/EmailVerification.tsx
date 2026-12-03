import { useEffect, useRef, useState } from 'react'
import { Badge, Button } from '../../components/ui/Controls'
import { describeAuthError } from '../../services/auth.service'
import {
  currentEmailVerified,
  refreshEmailVerification,
  requestEmailVerification,
} from '../../services/email-verification.service'

const RESEND_MS = 60_000

export default function EmailVerification({ uid }: { uid: string }) {
  const [verified, setVerified] = useState(() => currentEmailVerified(uid))
  const [sent, setSent] = useState(false)
  const [cooldown, setCooldown] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const lock = useRef(false)
  const readyAt = useRef(0)
  useEffect(() => {
    if (!cooldown) return
    const timer = window.setTimeout(
      () => setCooldown(false),
      Math.max(0, readyAt.current - Date.now()),
    )
    return () => window.clearTimeout(timer)
  }, [cooldown])

  async function verify(action: 'send' | 'check') {
    if (lock.current || (action === 'send' && Date.now() < readyAt.current)) return
    lock.current = true
    setBusy(true)
    setMessage('')
    setError('')
    try {
      const result =
        action === 'send'
          ? await requestEmailVerification(uid)
          : (await refreshEmailVerification(uid))
            ? 'verified'
            : 'pending'
      setVerified(result === 'verified')
      if (result === 'sent') {
        readyAt.current = Date.now() + RESEND_MS
        setCooldown(true)
        setSent(true)
        setMessage('Enviamos el enlace. Abrilo desde tu correo y después actualizá el estado.')
      } else if (result === 'pending') {
        setMessage('El correo sigue sin verificar. Revisá tu bandeja o correo no deseado.')
      } else {
        setMessage('Correo verificado.')
      }
    } catch (err) {
      const fallback =
        action === 'send'
          ? 'No pudimos enviar el correo de verificación. Volvé a intentar.'
          : 'No pudimos actualizar la verificación. Volvé a intentar.'
      setError(describeAuthError(err, fallback).message)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  return (
    <section
      aria-label="Verificación del correo"
      aria-busy={busy}
      className="mb-6 space-y-3 rounded-md border border-vault-border p-4"
    >
      <Badge tone={verified ? 'gold' : 'neutral'}>
        {verified ? 'Correo verificado' : 'Correo pendiente de verificación'}
      </Badge>
      {!verified && (
        <>
          <p className="text-sm text-vault-secondary">
            Firebase envía el enlace a la dirección de tu sesión.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              disabled={busy || cooldown}
              onClick={() => void verify('send')}
            >
              {sent ? 'Reenviar correo de verificación' : 'Enviar correo de verificación'}
            </Button>
            <Button variant="ghost" disabled={busy} onClick={() => void verify('check')}>
              Actualizar verificación
            </Button>
          </div>
          {cooldown && (
            <p className="text-sm text-vault-secondary">
              Podés reenviar el enlace después de un minuto.
            </p>
          )}
        </>
      )}
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-vault-error">
          {error}
        </p>
      )}
    </section>
  )
}
