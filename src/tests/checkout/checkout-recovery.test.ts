import { describe, expect, it, vi } from 'vitest'
import {
  checkoutMarker,
  expireCheckoutMarker,
  withCheckoutLock,
} from '../../services/checkout.service'

const uid = 'recovery-test-owner'
const id = 'c59406b0-419d-4cf9-a87d-ef405dd04255'
const successor = '674b48f8-7c19-45da-a2ee-874eccc1a75b'
const key = 'comic-vault:pending-checkout:' + uid

describe('checkout marker persistence', () => {
  it('shares only metadata, isolates UIDs and preserves a newer attempt when clearing', () => {
    checkoutMarker(uid, id)
    const stored = JSON.parse(localStorage.getItem(key) ?? 'null')
    expect(stored).toEqual({ id, createdAt: expect.any(Number) })
    expect(checkoutMarker(uid)).toBe(id)
    expect(checkoutMarker('other')).toBeNull()
    checkoutMarker(uid, successor)
    checkoutMarker(uid, null, id)
    expect(checkoutMarker(uid)).toBe(successor)
    checkoutMarker(uid, null, successor)
    expect(checkoutMarker(uid)).toBeNull()
  })

  it('clears expired markers only after the relevant attempt has been verified absent', () => {
    const now = Date.now()
    localStorage.setItem(key, JSON.stringify({ id, createdAt: now - 25 * 60 * 60 * 1000 }))
    expect(checkoutMarker(uid)).toBe(id)
    expect(expireCheckoutMarker(uid, successor)).toBe(false)
    expect(expireCheckoutMarker(uid, id)).toBe(true)
    expect(checkoutMarker(uid)).toBeNull()
  })

  it('migrates recovery from a v0.7 tab and can run with no browser lock manager', async () => {
    sessionStorage.setItem(key, id)
    expect(checkoutMarker(uid)).toBe(id)
    expect(localStorage.getItem(key)).toContain(id)
    expect(await withCheckoutLock(uid, async () => 'verified')).toBe('verified')
    checkoutMarker(uid, null, id)
    expect(sessionStorage.getItem(key)).toBeNull()
  })

  it('keeps a known intent visible if the wall clock moves backwards', () => {
    localStorage.setItem(key, JSON.stringify({ id, createdAt: Date.now() + 60000 }))
    expect(checkoutMarker(uid)).toBe(id)
    expect(expireCheckoutMarker(uid, id)).toBe(false)
    checkoutMarker(uid, null, id)
  })

  it('executes a confirmation inside the per-account Web Lock when available', async () => {
    const request = vi.fn(async (_name: string, callback: () => Promise<string>) => callback())
    const base = Object.getOwnPropertyDescriptor(navigator, 'locks')
    Object.defineProperty(navigator, 'locks', { configurable: true, value: { request } })
    try {
      expect(await withCheckoutLock(uid, async () => 'verified')).toBe('verified')
      expect(request).toHaveBeenCalledWith(key, expect.any(Function))
    } finally {
      if (base) Object.defineProperty(navigator, 'locks', base)
      else Reflect.deleteProperty(navigator, 'locks')
    }
  })
})
