import { describe, expect, it } from 'vitest'

import { getFirebaseConfig } from '../../config/env'

const validEnv = {
  VITE_FIREBASE_API_KEY: 'test-api-key',
  VITE_FIREBASE_AUTH_DOMAIN: 'test.firebaseapp.com',
  VITE_FIREBASE_PROJECT_ID: 'test-project',
  VITE_FIREBASE_STORAGE_BUCKET: 'test.appspot.com',
  VITE_FIREBASE_MESSAGING_SENDER_ID: '123456789',
  VITE_FIREBASE_APP_ID: 'test-app-id',
}

describe('getFirebaseConfig', () => {
  it('returns the expected Firebase configuration', () => {
    expect(getFirebaseConfig(validEnv)).toEqual({
      apiKey: 'test-api-key',
      authDomain: 'test.firebaseapp.com',
      projectId: 'test-project',
      storageBucket: 'test.appspot.com',
      messagingSenderId: '123456789',
      appId: 'test-app-id',
    })
  })

  it('throws an error when a required variable is missing', () => {
    expect(() =>
      getFirebaseConfig({
        ...validEnv,
        VITE_FIREBASE_API_KEY: undefined,
      }),
    ).toThrow('VITE_FIREBASE_API_KEY')
  })

  it('throws an error when a variable is empty', () => {
    expect(() =>
      getFirebaseConfig({
        ...validEnv,
        VITE_FIREBASE_PROJECT_ID: '',
      }),
    ).toThrow('VITE_FIREBASE_PROJECT_ID')
  })

  it('rejects whitespace-only values', () => {
    expect(() =>
      getFirebaseConfig({
        ...validEnv,
        VITE_FIREBASE_APP_ID: '   ',
      }),
    ).toThrow('VITE_FIREBASE_APP_ID')
  })

  it('reports multiple missing variables', () => {
    expect(() =>
      getFirebaseConfig({
        ...validEnv,
        VITE_FIREBASE_API_KEY: '',
        VITE_FIREBASE_AUTH_DOMAIN: '',
      }),
    ).toThrow(
      'Missing Firebase environment variables: VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN',
    )
  })

  it('rejects an empty environment configuration', () => {
    expect(() => getFirebaseConfig({})).toThrow('Missing Firebase environment variables:')
  })

  it('does not expose configuration values in error messages', () => {
    expect(() =>
      getFirebaseConfig({
        ...validEnv,
        VITE_FIREBASE_APP_ID: '',
      }),
    ).toThrow(/^Missing Firebase environment variables: VITE_FIREBASE_APP_ID$/)
  })
})
