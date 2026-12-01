import { getApp, getApps, initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, GoogleAuthProvider } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'
import { getFirebaseConfig } from './env'

const emulator =
  import.meta.env.DEV &&
  (import.meta.env.MODE === 'test' || import.meta.env.VITE_FIREBASE_USE_EMULATORS === 'true')
const demoProject = 'demo-comic-vault'
const firebaseConfig = emulator
  ? { projectId: demoProject, apiKey: 'demo-api-key', authDomain: demoProject + '.firebaseapp.com' }
  : getFirebaseConfig(import.meta.env)
const name = emulator ? demoProject : '[DEFAULT]'
const app = getApps().some((existing) => existing.name === name)
  ? emulator
    ? getApp(name)
    : getApp()
  : emulator
    ? initializeApp(firebaseConfig, name)
    : initializeApp(firebaseConfig)

const auth = getAuth(app)
const db = getFirestore(app)
if (emulator && !auth.emulatorConfig) {
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
}

const googleProvider = new GoogleAuthProvider()

export { app, auth, db, googleProvider }
