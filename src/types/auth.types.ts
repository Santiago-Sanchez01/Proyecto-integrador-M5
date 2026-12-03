import type { UserProfile } from './user.types.js'

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput {
  displayName: string
  email: string
  password: string
}

export interface ResetPasswordInput {
  email: string
}

export interface AuthError {
  code: string
  message: string
}

export type AuthState =
  | {
      status: 'loading'
      user: null
      error: null
    }
  | {
      status: 'unauthenticated'
      user: null
      error: null
    }
  | {
      status: 'authenticated'
      user: UserProfile
      error: null
    }
  | {
      status: 'error'
      user: null
      error: AuthError
    }

export interface AuthActions {
  login: (input: LoginInput) => Promise<void>
  register: (input: RegisterInput) => Promise<void>
  loginWithGoogle: () => Promise<void>
  logout: () => Promise<void>
  resetPassword: (input: ResetPasswordInput) => Promise<void>
  clearError: () => void
}

export type AuthContextValue = AuthState & AuthActions
