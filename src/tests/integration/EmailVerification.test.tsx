import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import EmailVerification from '../../pages/auth/EmailVerification'
import {
  currentEmailVerified,
  refreshEmailVerification,
  requestEmailVerification,
} from '../../services/email-verification.service'

vi.mock('../../services/email-verification.service', () => ({
  currentEmailVerified: vi.fn(() => false),
  refreshEmailVerification: vi.fn(),
  requestEmailVerification: vi.fn(),
}))

afterEach(() => vi.useRealTimers())

describe('Account email verification', () => {
  it('sends and resends only after the cooldown, then reflects Firebase confirmation', async () => {
    vi.useFakeTimers()
    vi.mocked(requestEmailVerification).mockResolvedValue('sent')
    vi.mocked(refreshEmailVerification).mockResolvedValueOnce(false).mockResolvedValueOnce(true)
    render(<EmailVerification uid="signed-in-user" />)
    const send = screen.getByRole('button', { name: 'Enviar correo de verificación' })
    const check = screen.getByRole('button', { name: 'Actualizar verificación' })
    await act(async () => {
      fireEvent.click(send)
      fireEvent.click(send)
    })
    expect(requestEmailVerification).toHaveBeenCalledExactlyOnceWith('signed-in-user')
    expect(screen.getByRole('status')).toHaveTextContent('Enviamos el enlace')
    const resend = screen.getByRole('button', { name: 'Reenviar correo de verificación' })
    expect(resend).toBeDisabled()
    await act(async () => {
      fireEvent.click(check)
    })
    expect(screen.getByRole('status')).toHaveTextContent('sigue sin verificar')
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000)
    })
    expect(resend).toBeEnabled()
    await act(async () => {
      fireEvent.click(resend)
    })
    expect(requestEmailVerification).toHaveBeenCalledTimes(2)
    await act(async () => {
      fireEvent.click(check)
    })
    expect(screen.getByRole('status')).toHaveTextContent('Correo verificado')
    expect(
      screen.queryByRole('button', { name: 'Reenviar correo de verificación' }),
    ).not.toBeInTheDocument()
  })

  it('reports provider throttling while preserving the pending state', async () => {
    vi.mocked(requestEmailVerification).mockRejectedValueOnce({ code: 'auth/too-many-requests' })
    render(<EmailVerification uid="signed-in-user" />)
    fireEvent.click(screen.getByRole('button', { name: 'Enviar correo de verificación' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Hubo demasiados intentos')
    expect(screen.getByText('Correo pendiente de verificación')).toBeInTheDocument()
  })

  it('does not offer to send a verification email to an already verified session', () => {
    vi.mocked(currentEmailVerified).mockReturnValueOnce(true)
    render(<EmailVerification uid="signed-in-user" />)
    expect(screen.getByText('Correo verificado')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
