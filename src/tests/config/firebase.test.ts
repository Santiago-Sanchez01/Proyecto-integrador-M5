import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => {
  const app = { name: '[DEFAULT]' }
  const auth = { name: 'mock-auth' }
  const db = { name: 'mock-firestore' }

  return {
    app,
    auth,
    db,
    getApps: vi.fn<() => { name: string }[]>(() => []),
    getApp: vi.fn(() => app),
    initializeApp: vi.fn(() => app),
    getAuth: vi.fn(() => auth),
    getFirestore: vi.fn(() => db),
    connectFirestoreEmulator: vi.fn(),
    connectAuthEmulator: vi.fn(),
    GoogleAuthProvider: vi.fn(function MockGoogleAuthProvider() {}),
  }
})

vi.mock('firebase/app', () => ({
  getApps: mocks.getApps,
  getApp: mocks.getApp,
  initializeApp: mocks.initializeApp,
}))

vi.mock('firebase/auth', () => ({
  getAuth: mocks.getAuth,
  connectAuthEmulator: mocks.connectAuthEmulator,
  GoogleAuthProvider: mocks.GoogleAuthProvider,
}))

vi.mock('firebase/firestore', () => ({
  getFirestore: mocks.getFirestore,
  connectFirestoreEmulator: mocks.connectFirestoreEmulator,
}))

describe('Firebase configuration', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.clearAllMocks()

    mocks.getApps.mockReturnValue([])
    vi.stubEnv('MODE', 'production')
    vi.stubEnv('DEV', false)

    vi.stubEnv('VITE_FIREBASE_API_KEY', 'test-api-key')
    vi.stubEnv('VITE_FIREBASE_AUTH_DOMAIN', 'test.firebaseapp.com')
    vi.stubEnv('VITE_FIREBASE_PROJECT_ID', 'test-project')
    vi.stubEnv('VITE_FIREBASE_STORAGE_BUCKET', 'test.appspot.com')
    vi.stubEnv('VITE_FIREBASE_MESSAGING_SENDER_ID', '123456789')
    vi.stubEnv('VITE_FIREBASE_APP_ID', 'test-app-id')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('uses the isolated demo project and loopback when development opts in', async () => {
    vi.stubEnv('DEV', true)
    vi.stubEnv('MODE', 'development')
    vi.stubEnv('VITE_FIREBASE_USE_EMULATORS', 'true')
    await import('../../config/firebase')
    expect(mocks.initializeApp).toHaveBeenCalledWith(
      expect.objectContaining({ projectId: 'demo-comic-vault' }),
      'demo-comic-vault',
    )
    expect(mocks.connectFirestoreEmulator).toHaveBeenCalledWith(mocks.db, '127.0.0.1', 8080)
    expect(mocks.connectAuthEmulator).toHaveBeenCalledWith(
      mocks.auth,
      'http://127.0.0.1:9099',
      expect.any(Object),
    )
  })

  it('ignores emulator opt-in in the production build', async () => {
    vi.stubEnv('VITE_FIREBASE_USE_EMULATORS', 'true')
    await import('../../config/firebase')
    expect(mocks.connectAuthEmulator).not.toHaveBeenCalled()
    expect(mocks.connectFirestoreEmulator).not.toHaveBeenCalled()
  })

  it('initializes Firebase when no default app exists', async () => {
    const firebase = await import('../../config/firebase')

    expect(mocks.initializeApp).toHaveBeenCalledTimes(1)

    expect(mocks.initializeApp).toHaveBeenCalledWith({
      apiKey: 'test-api-key',
      authDomain: 'test.firebaseapp.com',
      projectId: 'test-project',
      storageBucket: 'test.appspot.com',
      messagingSenderId: '123456789',
      appId: 'test-app-id',
    })

    expect(firebase.app).toBe(mocks.app)
  })

  it('reuses an existing default Firebase app', async () => {
    mocks.getApps.mockReturnValue([mocks.app])

    const firebase = await import('../../config/firebase')

    expect(mocks.getApp).toHaveBeenCalledTimes(1)
    expect(mocks.initializeApp).not.toHaveBeenCalled()
    expect(firebase.app).toBe(mocks.app)
  })

  it('initializes the default app when only a named app exists', async () => {
    mocks.getApps.mockReturnValue([{ name: 'secondary-app' }])

    await import('../../config/firebase')

    expect(mocks.initializeApp).toHaveBeenCalledTimes(1)
    expect(mocks.getApp).not.toHaveBeenCalled()
  })

  it('initializes and exports the required Firebase services', async () => {
    const firebase = await import('../../config/firebase')

    expect(mocks.getAuth).toHaveBeenCalledWith(mocks.app)
    expect(mocks.getFirestore).toHaveBeenCalledWith(mocks.app)
    expect(mocks.GoogleAuthProvider).toHaveBeenCalledTimes(1)

    expect(firebase.auth).toBe(mocks.auth)
    expect(firebase.db).toBe(mocks.db)
    expect(firebase.googleProvider).toBeInstanceOf(mocks.GoogleAuthProvider)
  })

  it('does not initialize Firebase when configuration is invalid', async () => {
    vi.stubEnv('VITE_FIREBASE_API_KEY', '')

    await expect(import('../../config/firebase')).rejects.toThrow('VITE_FIREBASE_API_KEY')

    expect(mocks.initializeApp).not.toHaveBeenCalled()
    expect(mocks.getAuth).not.toHaveBeenCalled()
    expect(mocks.getFirestore).not.toHaveBeenCalled()
    expect(mocks.GoogleAuthProvider).not.toHaveBeenCalled()
  })
})
