import {
  createUserWithEmailAndPassword,
  onIdTokenChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth'
import type { User } from 'firebase/auth'
import { auth, googleProvider } from '../config/firebase'
import type { AuthError, LoginInput, RegisterInput, ResetPasswordInput } from '../types'

const messages: Record<string, string> = {
  'auth/email-already-in-use':
    'Ya hay una cuenta con ese correo. Iniciá sesión o recuperá tu contraseña.',
  'auth/invalid-credential': 'El correo o la contraseña son incorrectos.',
  'auth/wrong-password': 'El correo o la contraseña son incorrectos.',
  'auth/user-not-found': 'El correo o la contraseña son incorrectos.',
  'auth/invalid-email': 'Ingresá un correo electrónico válido.',
  'auth/weak-password': 'Elegí una contraseña más segura.',
  'auth/popup-closed-by-user': 'Cerraste la ventana de Google antes de iniciar sesión.',
  'auth/cancelled-popup-request': 'Se canceló la ventana de Google. Volvé a intentar.',
  'auth/popup-blocked':
    'El navegador bloqueó la ventana de Google. Permití ventanas emergentes y reintentá.',
  'auth/account-exists-with-different-credential':
    'Ya existe una cuenta con ese correo. Usá el método de ingreso original.',
  'auth/unauthorized-domain':
    'Este dominio todavía no está habilitado para iniciar sesión con Google.',
  'auth/too-many-requests': 'Hubo demasiados intentos. Esperá un momento antes de volver a probar.',
  'auth/network-request-failed': 'No pudimos conectarnos. Revisá tu conexión y reintentá.',
  'auth/user-disabled': 'Tu cuenta está deshabilitada.',
  'auth/user-token-expired': 'Tu sesión venció. Volvé a iniciar sesión.',
  'auth/invalid-user-token': 'Tu sesión dejó de ser válida. Volvé a iniciar sesión.',
  'permission-denied':
    'Firebase rechazó el acceso al perfil. Revisá la sesión o la configuración del entorno.',
  'invalid-profile': 'Revisá el nombre y la URL HTTPS de la foto.',
  'missing-profile-email':
    'La cuenta no tiene un correo disponible. Ingresá con una cuenta que comparta tu email.',
}

export function describeAuthError(
  error: unknown,
  fallback = 'No pudimos completar la operación. Volvé a intentar.',
): AuthError {
  const code =
    typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string'
      ? error.code
      : 'unknown'
  return {
    code,
    message: Object.prototype.hasOwnProperty.call(messages, code) ? messages[code] : fallback,
  }
}

export const authService = {
  subscribe: (listener: (user: User | null) => void, onError: (error: Error) => void) =>
    onIdTokenChanged(auth, listener, onError),
  current: () => auth.currentUser,
  login: async ({ email, password }: LoginInput) => {
    await signInWithEmailAndPassword(auth, email.trim(), password)
  },
  register: async ({ email, password, displayName }: RegisterInput) => {
    const result = await createUserWithEmailAndPassword(auth, email.trim(), password)
    await updateProfile(result.user, { displayName: displayName.trim() })
  },
  google: async () => {
    await signInWithPopup(auth, googleProvider)
  },
  logout: () => signOut(auth),
  reset: async ({ email }: ResetPasswordInput) => {
    try {
      await sendPasswordResetEmail(auth, email.trim())
    } catch (error) {
      if (describeAuthError(error).code !== 'auth/user-not-found') throw error
    }
  },
}
