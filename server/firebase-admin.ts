import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

export function checkoutAdmin() {
  const demo = process.env.FIREBASE_CHECKOUT_USE_EMULATORS === 'true'
  const projectId = demo ? 'demo-comic-vault' : process.env.FIREBASE_ADMIN_PROJECT_ID
  if (demo) {
    if (
      process.env.VERCEL_ENV === 'production' ||
      process.env.NODE_ENV === 'production' ||
      process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9099' ||
      process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080'
    )
      throw new Error('Invalid checkout emulator configuration')
  } else if (
    process.env.VERCEL_ENV !== 'production' ||
    projectId !== 'comic-vault-ecomerce' ||
    process.env.FIREBASE_AUTH_EMULATOR_HOST ||
    process.env.FIRESTORE_EMULATOR_HOST
  ) {
    throw new Error('Invalid checkout environment')
  }
  const name = 'checkout-' + projectId
  const existing = getApps().find((app) => app.name === name)
  if (existing) return { auth: getAuth(existing), db: getFirestore(existing) }
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n')
  if (!demo && (!clientEmail || !privateKey)) throw new Error('Checkout credentials unavailable')
  const app = initializeApp(
    {
      projectId,
      ...(clientEmail && privateKey && !demo
        ? { credential: cert({ projectId, clientEmail, privateKey }) }
        : {}),
    },
    name,
  )
  return { auth: getAuth(app), db: getFirestore(app) }
}
