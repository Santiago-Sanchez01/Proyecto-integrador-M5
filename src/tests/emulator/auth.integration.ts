import { afterAll, describe, expect, it, vi } from 'vitest'
import { deleteApp } from 'firebase/app'
import { applyActionCode, confirmPasswordReset } from 'firebase/auth'
import { app, auth } from '../../config/firebase'
import { getCart, updateCart } from '../../services/cart.service'
import { createSeedCatalog } from '../../data/catalog'
import { createCartItem } from '../../utils/cart.utils'
import { mergeCarts } from '../../utils/cart-sync'
import { authService } from '../../services/auth.service'
import {
  currentEmailVerified,
  refreshEmailVerification,
  requestEmailVerification,
} from '../../services/email-verification.service'
import {
  createCustomerProfile,
  getUserProfile,
  updateUserProfile,
} from '../../services/user.service'

afterAll(() => deleteApp(app))

describe('Authentication and Firestore profile in the Firebase emulators', () => {
  it('sends a verification link only for the signed-in UID and reloads its verified status', async () => {
    const email = 'verify-' + crypto.randomUUID() + '@example.test'
    await authService.register({
      email,
      password: 'emulator-verify-password',
      displayName: 'Verificación',
    })
    const uid = authService.current()?.uid
    if (!uid) throw new Error('Missing emulator user')
    try {
      expect(currentEmailVerified(uid)).toBe(false)
      await expect(requestEmailVerification('other-uid')).rejects.toMatchObject({
        code: 'auth/user-token-expired',
      })
      await expect(requestEmailVerification(uid)).resolves.toBe('sent')
      await expect(refreshEmailVerification(uid)).resolves.toBe(false)

      const response = await fetch(
        'http://127.0.0.1:9099/emulator/v1/projects/demo-comic-vault/oobCodes',
      )
      expect(response.ok).toBe(true)
      const data: unknown = await response.json()
      if (
        typeof data !== 'object' ||
        !data ||
        !('oobCodes' in data) ||
        !Array.isArray(data.oobCodes)
      )
        throw new Error('Unexpected OOB response')
      const entry: unknown = data.oobCodes.find(
        (item: unknown) =>
          typeof item === 'object' && item !== null && 'email' in item && item.email === email,
      )
      if (
        typeof entry !== 'object' ||
        !entry ||
        !('oobCode' in entry) ||
        typeof entry.oobCode !== 'string'
      )
        throw new Error('Missing verification code')
      await applyActionCode(auth, entry.oobCode)
      await expect(refreshEmailVerification(uid)).resolves.toBe(true)
      expect(currentEmailVerified(uid)).toBe(true)
      await expect(requestEmailVerification(uid)).resolves.toBe('verified')
      const verifiedUser = authService.current()
      if (!verifiedUser) throw new Error('Missing verified emulator user')
      expect((await verifiedUser.getIdTokenResult(true)).claims.admin).toBeUndefined()
    } finally {
      await authService.logout()
    }
  })

  it('persists an idempotent cart transaction across logins and rejects access for a different user', async () => {
    const { default: cartApi } = await import('../../../api/cart')
    vi.stubEnv('FIREBASE_CHECKOUT_USE_EMULATORS', 'true')
    const originalFetch = globalThis.fetch
    const transport = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation((input, init) =>
        input === '/api/cart'
          ? cartApi.fetch(new Request('http://127.0.0.1/api/cart', init))
          : originalFetch(input, init),
      )
    try {
      const email = 'cart-' + crypto.randomUUID() + '@example.test'
      const password = 'emulator-cart-password'
      await authService.register({ email, password, displayName: 'Carrito' })
      const uid = authService.current()?.uid
      if (!uid) throw new Error('Missing emulator user')
      const guest = [createCartItem(createSeedCatalog()[0], 2)]
      await updateCart(uid, (items) => mergeCarts(items, guest))
      await updateCart(uid, (items) => mergeCarts(items, guest))
      await authService.logout()
      await authService.login({ email, password })
      expect((await getCart(uid))?.items).toEqual(guest)
      await authService.logout()
      await authService.register({ email: 'other-' + email, password, displayName: 'Otra cuenta' })
      await expect(getCart(uid)).rejects.toMatchObject({ code: 'permission-denied' })
      await authService.logout()
    } finally {
      transport.mockRestore()
      vi.unstubAllEnvs()
    }
  })
  it('registers, provisions a profile idempotently, resets the password and logs in again', async () => {
    expect(app.options.projectId).toBe('demo-comic-vault')
    expect(auth.emulatorConfig?.host).toBe('127.0.0.1')
    const email = 'collector-' + crypto.randomUUID() + '@example.test'
    const password = 'emulator-fixture-password'
    const nextPassword = 'emulator-fixture-updated'
    await authService.register({ email, password, displayName: 'Coleccionista de prueba' })
    const user = authService.current()
    if (!user) throw new Error('Expected signed-in emulator user')
    expect(user.displayName).toBe('Coleccionista de prueba')
    const token = await user.getIdTokenResult()
    expect(token.claims.admin).toBeUndefined()
    await createCustomerProfile('Coleccionista de prueba')
    await createCustomerProfile('This should not overwrite the profile')
    const profile = await getUserProfile(user.uid)
    expect(profile).toMatchObject({
      uid: user.uid,
      email,
      displayName: 'Coleccionista de prueba',
      role: 'customer',
    })
    await updateUserProfile({
      displayName: 'Nombre actualizado',
      photoURL: 'https://example.test/photo.png',
    })
    await expect(getUserProfile(user.uid)).resolves.toMatchObject({
      displayName: 'Nombre actualizado',
      photoURL: 'https://example.test/photo.png',
    })
    await authService.logout()
    expect(authService.current()).toBeNull()
    await authService.reset({ email })
    const response = await fetch(
      'http://127.0.0.1:9099/emulator/v1/projects/demo-comic-vault/oobCodes',
    )
    expect(response.ok).toBe(true)
    const data: unknown = await response.json()
    if (typeof data !== 'object' || !data || !('oobCodes' in data) || !Array.isArray(data.oobCodes))
      throw new Error('Unexpected OOB response')
    const entry: unknown = data.oobCodes.find(
      (item: unknown) =>
        typeof item === 'object' && item !== null && 'email' in item && item.email === email,
    )
    if (
      typeof entry !== 'object' ||
      !entry ||
      !('oobCode' in entry) ||
      typeof entry.oobCode !== 'string'
    )
      throw new Error('Missing reset code')
    await confirmPasswordReset(auth, entry.oobCode, nextPassword)
    await authService.login({ email, password: nextPassword })
    expect(authService.current()?.uid).toBe(user.uid)
    await authService.logout()
  })
})
