import { act, configure, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import App from '../../App'
import { describeAuthError } from '../../services/auth.service'
import { safeReturnPath } from '../../routes/return-path'
import type { UserProfile } from '../../types'

configure({ asyncUtilTimeout: 5000 })
vi.setConfig({ testTimeout: 15000 })

const fixtures = vi.hoisted(() => {
  type TestUser = {
    uid: string
    email: string
    displayName: string
    photoURL: null
    getIdTokenResult: () => Promise<{ claims: Record<string, unknown> }>
  }
  const state = {
    user: null as TestUser | null,
    observe: undefined as ((user: TestUser | null) => void) | undefined,
    claims: {} as Record<string, unknown>,
  }
  const makeUser = (displayName: string): TestUser => ({
    uid: 'fixture-user',
    email: 'test@example.com',
    displayName,
    photoURL: null,
    getIdTokenResult: async () => ({ claims: state.claims }),
  })
  const emit = (user: TestUser | null) => {
    state.user = user
    state.observe?.(user)
  }
  return {
    state,
    emit,
    makeUser,
    subscribe: vi.fn((listener: (user: TestUser | null) => void) => {
      state.observe = listener
      void Promise.resolve().then(() => {
        if (state.observe === listener) listener(state.user)
      })
      return () => {
        state.observe = undefined
      }
    }),
    login: vi.fn(async () => {
      emit(makeUser('Coleccionista'))
    }),
    register: vi.fn(async (input: { displayName: string }) => {
      emit(makeUser(input.displayName))
    }),
    google: vi.fn(async () => {
      emit(makeUser('Google'))
    }),
    logout: vi.fn(async () => {
      emit(null)
    }),
    reset: vi.fn(async () => undefined),
    getProfile: vi.fn<(uid: string) => Promise<UserProfile | null>>(),
    createProfile: vi.fn<(name: string, photo: string | null) => Promise<void>>(),
    updateProfile: vi.fn(),
  }
})
vi.mock('../../services/auth.service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../services/auth.service')>()),
  authService: {
    subscribe: fixtures.subscribe,
    current: () => fixtures.state.user,
    login: fixtures.login,
    register: fixtures.register,
    google: fixtures.google,
    logout: fixtures.logout,
    reset: fixtures.reset,
  },
}))
vi.mock('../../services/user.service', () => ({
  getUserProfile: fixtures.getProfile,
  createCustomerProfile: fixtures.createProfile,
  updateUserProfile: fixtures.updateProfile,
}))
vi.mock('../../services/product.service', () => ({
  listProducts: vi.fn(async () => ({ products: [], nextCursor: null })),
  getProduct: vi.fn(async () => null),
}))
const profile: UserProfile = {
  uid: 'fixture-user',
  email: 'test@example.com',
  displayName: 'Perfil guardado',
  photoURL: null,
  role: 'customer',
  createdAt: new Date(),
  updatedAt: new Date(),
}
function renderAt(path: string) {
  window.history.replaceState(null, '', path)
  return render(<App />)
}

describe('Authentication and route protection', () => {
  beforeEach(() => {
    fixtures.state.user = null
    fixtures.state.claims = {}
    fixtures.getProfile.mockReset().mockResolvedValue(profile)
    fixtures.createProfile.mockResolvedValue(undefined)
  })

  it('logs in and returns to the requested protected route', async () => {
    const user = userEvent.setup()
    renderAt('/orders/abc')
    await screen.findByRole('heading', { name: 'Iniciar sesión' })
    await user.type(screen.getByLabelText('Correo electrónico'), 'test@example.com')
    await user.type(screen.getByLabelText('Contraseña', { selector: 'input' }), 'password')
    await user.click(screen.getByRole('button', { name: 'Ingresar' }))
    expect(await screen.findByRole('heading', { name: 'Detalle del pedido' })).toBeInTheDocument()
    expect(fixtures.login).toHaveBeenCalledWith({ email: 'test@example.com', password: 'password' })
    expect(fixtures.createProfile).not.toHaveBeenCalled()
  })
  it('registers and provisions a profile using the registered name', async () => {
    fixtures.getProfile.mockResolvedValueOnce(null)
    const user = userEvent.setup()
    renderAt('/register')
    await screen.findByRole('heading', { name: 'Creá tu cuenta' })
    await user.type(screen.getByLabelText('Nombre'), 'Nueva Persona')
    await user.type(screen.getByLabelText('Correo electrónico'), 'test@example.com')
    const password = screen.getByLabelText('Contraseña', { selector: 'input' })
    await user.type(password, 'password')
    await user.click(screen.getByRole('button', { name: 'Mostrar contraseña' }))
    expect(password).toHaveAttribute('type', 'text')
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))
    await screen.findByRole('heading', { name: 'Mi cuenta' })
    expect(fixtures.createProfile).toHaveBeenCalledWith('Nueva Persona', null)
  })
  it('accepts Google and lets users log out', async () => {
    const user = userEvent.setup()
    renderAt('/login')
    await user.click(await screen.findByRole('button', { name: 'Continuar con Google' }))
    await screen.findByRole('heading', { name: 'Mi cuenta' })
    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(fixtures.logout).toHaveBeenCalled()
  })
  it('submits password recovery without exposing account existence', async () => {
    const user = userEvent.setup()
    renderAt('/forgot-password')
    await screen.findByRole('heading', { name: 'Recuperá tu contraseña' })
    await user.type(screen.getByLabelText('Correo electrónico'), 'test@example.com')
    await user.click(screen.getByRole('button', { name: 'Enviar enlace' }))
    expect(await screen.findByRole('status')).toHaveTextContent(/Si el correo está asociado/)
    expect(fixtures.reset).toHaveBeenCalledWith({ email: 'test@example.com' })
  })
  it('uses only the claim for admin access and refreshes on token changes', async () => {
    fixtures.getProfile.mockResolvedValue({ ...profile, role: 'admin' })
    fixtures.state.user = fixtures.makeUser('Usuario')
    renderAt('/admin')
    expect(await screen.findByRole('alert')).toHaveTextContent('No tenés permiso')
    fixtures.getProfile.mockResolvedValue(profile)
    fixtures.state.claims = { admin: true }
    await act(async () => fixtures.emit(fixtures.state.user))
    expect(await screen.findByRole('heading', { name: 'Administración' })).toBeInTheDocument()
  })
  it('retries a profile read after an authorization error', async () => {
    fixtures.state.user = fixtures.makeUser('Usuario')
    fixtures.getProfile.mockRejectedValueOnce({ code: 'permission-denied' })
    renderAt('/account')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Firebase rechazó el acceso al perfil',
    )
    await userEvent.setup().click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByRole('heading', { name: 'Mi cuenta' })).toBeInTheDocument()
  })
  it('translates known failures and sanitizes return destinations', () => {
    expect(describeAuthError({ code: 'auth/popup-closed-by-user' }).message).toContain('Cerraste')
    expect(describeAuthError({ code: 'auth/email-already-in-use' }).message).toContain(
      'Ya hay una cuenta',
    )
    for (const path of [
      '//example.com',
      '/\\example.com',
      'https://example.com',
      '/login',
      '/orders/../login',
      '/orders/%2Fetc',
    ]) {
      expect(safeReturnPath(path)).toBe('/account')
    }
    expect(safeReturnPath('/orders/abc?active=1#section')).toBe('/orders/abc?active=1#section')
  })
})
