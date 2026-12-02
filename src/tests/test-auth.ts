import type { ContextType } from 'react'
import type { AuthContext } from '../contexts/auth-context'

const noOp = () => undefined
const noAction = async () => undefined
export const guestAuth = {
  status: 'unauthenticated',
  user: null,
  error: null,
  isAdmin: false,
  actionError: null,
  login: noAction,
  register: noAction,
  loginWithGoogle: noAction,
  logout: noAction,
  resetPassword: noAction,
  clearError: noOp,
  retryProfile: noOp,
  refreshClaims: noAction,
  updateProfile: noAction,
} satisfies NonNullable<ContextType<typeof AuthContext>>
