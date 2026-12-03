import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { User } from 'firebase/auth'
import { authService, describeAuthError } from '../services/auth.service'
import { createCustomerProfile, getUserProfile, updateUserProfile } from '../services/user.service'
import type { AuthError, AuthState, RegisterInput, UpdateUserProfileInput } from '../types'
import { AuthContext } from './auth-context'

const loading: AuthState = { status: 'loading', user: null, error: null }
type Session = { state: AuthState; isAdmin: boolean }

async function resolveProfile(user: User) {
  const existing = await getUserProfile(user.uid)
  if (existing) return existing
  if (!user.email) throw { code: 'missing-profile-email' }
  const displayName = (
    user.displayName?.trim() ||
    user.email.split('@')[0] ||
    'Coleccionista'
  ).slice(0, 200)
  const photoURL =
    user.photoURL?.startsWith('https://') && user.photoURL.length <= 2048 ? user.photoURL : null
  if (authService.current()?.uid !== user.uid) throw new Error('Session changed')
  await createCustomerProfile(displayName, photoURL)
  const profile = await getUserProfile(user.uid)
  if (!profile) throw new Error('Profile unavailable')
  return profile
}

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [session, dispatch] = useReducer((_current: Session, next: Session) => next, {
    state: loading,
    isAdmin: false,
  })
  const [actionError, setActionError] = useState<AuthError | null>(null)
  const registration = useRef<Promise<void>>()
  const generation = useRef(0)
  const active = useRef(false)
  const authenticatedUid = useRef<string>()
  const resolve = useCallback(async (user: User | null, showLoading = true) => {
    const request = ++generation.current
    const publish = (state: AuthState, isAdmin = false) => {
      if (active.current && request === generation.current) {
        authenticatedUid.current = state.status === 'authenticated' ? state.user.uid : undefined
        dispatch({ state, isAdmin })
      }
    }
    if (!user) {
      publish({ status: 'unauthenticated', user: null, error: null })
      return
    }
    if (showLoading) publish(loading)
    try {
      await registration.current
      if (
        !active.current ||
        request !== generation.current ||
        authService.current()?.uid !== user.uid
      )
        return
      const [profile, token] = await Promise.all([resolveProfile(user), user.getIdTokenResult()])
      publish({ status: 'authenticated', user: profile, error: null }, token.claims.admin === true)
    } catch (error) {
      publish({
        status: 'error',
        user: null,
        error: describeAuthError(error, 'Tu sesión está activa, pero no pudimos cargar el perfil.'),
      })
    }
  }, [])
  const clearError = useCallback(() => setActionError(null), [])

  useEffect(() => {
    active.current = true
    const invalidate = () => {
      generation.current++
    }
    const unsubscribe = authService.subscribe(
      (user) => {
        void resolve(user, user?.uid !== authenticatedUid.current)
      },
      (error) => {
        invalidate()
        authenticatedUid.current = undefined
        dispatch({
          state: { status: 'error', user: null, error: describeAuthError(error) },
          isAdmin: false,
        })
      },
    )
    return () => {
      active.current = false
      invalidate()
      unsubscribe()
    }
  }, [resolve])

  const perform = async (operation: () => Promise<void>) => {
    setActionError(null)
    try {
      await operation()
    } catch (error) {
      setActionError(describeAuthError(error))
      throw error
    }
  }

  const register = (input: RegisterInput) =>
    perform(async () => {
      const pending = Promise.resolve().then(() => authService.register(input))
      registration.current = pending
      try {
        await pending
      } finally {
        if (registration.current === pending) registration.current = undefined
      }
    })

  const updateProfile = (input: UpdateUserProfileInput) =>
    perform(async () => {
      const user = authService.current()
      if (!user) throw { code: 'auth/user-token-expired' }
      await updateUserProfile(input)
      if (authService.current()?.uid === user.uid) await resolve(user, false)
    })

  const refreshClaims = () =>
    perform(async () => {
      const user = authService.current()
      if (!user) throw { code: 'auth/user-token-expired' }
      await user.getIdTokenResult(true)
    })

  return (
    <AuthContext.Provider
      value={{
        ...session.state,
        isAdmin: session.isAdmin,
        actionError,
        login: (input) => perform(() => authService.login(input)),
        register,
        loginWithGoogle: () => perform(authService.google),
        logout: () => perform(authService.logout),
        resetPassword: (input) => perform(() => authService.reset(input)),
        clearError,
        retryProfile: () => {
          void resolve(authService.current())
        },
        refreshClaims,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
