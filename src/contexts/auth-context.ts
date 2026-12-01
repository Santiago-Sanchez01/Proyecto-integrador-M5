import { createContext, useContext } from 'react'
import type { AuthContextValue, AuthError, UpdateUserProfileInput } from '../types'

type SessionValue = AuthContextValue & {
  isAdmin: boolean
  actionError: AuthError | null
  retryProfile: () => void
  refreshClaims: () => Promise<void>
  updateProfile: (input: UpdateUserProfileInput) => Promise<void>
}

export const AuthContext = createContext<SessionValue | null>(null)

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('AuthProvider is required')
  return value
}
