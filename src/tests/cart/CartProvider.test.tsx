import { describe, expect, it, vi } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ContextType, ReactNode } from 'react'
import { AuthContext } from '../../contexts/auth-context'
import { useCart } from '../../contexts/cart-context'
import CartProvider from '../../contexts/CartProvider'
import { getCart, updateCart, watchCart } from '../../services/cart.service'
import { getActiveProductsByIds } from '../../services/product.service'
import { persistGuestCart, readGuestCart } from '../../utils/cart-storage'
import { createCartItem } from '../../utils/cart.utils'
import { createMockProduct } from '../fixtures/product.fixture'
import { guestAuth } from '../test-auth'
import type { CartItem } from '../../types'

vi.mock('../../services/cart.service', () => ({
  getCart: vi.fn(),
  updateCart: vi.fn(),
  watchCart: vi.fn(() => () => undefined),
}))
vi.mock('../../services/product.service', () => ({ getActiveProductsByIds: vi.fn() }))

const product = createMockProduct({ stock: 10 })
type Auth = NonNullable<ContextType<typeof AuthContext>>
function account(uid: string): Auth {
  return {
    ...guestAuth,
    status: 'authenticated',
    user: {
      uid,
      email: 'local@example.test',
      displayName: 'Local',
      role: 'customer',
      photoURL: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  }
}

function setup(initial: Auth = guestAuth) {
  let session = initial
  const hook = renderHook(() => useCart(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <AuthContext.Provider value={session}>
        <CartProvider>{children}</CartProvider>
      </AuthContext.Provider>
    ),
  })
  return {
    ...hook,
    changeSession(next: Auth) {
      session = next
      hook.rerender()
    },
  }
}

describe('useCart', () => {
  it('preserves unverified local snapshots without trusting their prices or overwriting storage', async () => {
    persistGuestCart([{ ...createCartItem(product), unitPriceInCents: 1 }])
    vi.mocked(getActiveProductsByIds).mockRejectedValueOnce(new Error('access denied'))
    const hook = setup()
    await waitFor(() => expect(hook.result.current.syncStatus).toBe('error'))
    expect(hook.result.current.canEdit).toBe(false)
    expect(hook.result.current.items).toEqual([])
    expect(readGuestCart().items[0].unitPriceInCents).toBe(1)
    vi.mocked(getActiveProductsByIds).mockResolvedValueOnce([product])
    act(() => hook.result.current.retry())
    await waitFor(() => expect(hook.result.current.syncStatus).toBe('idle'))
    expect(hook.result.current.summary.subtotalInCents).toBe(product.priceInCents)
  })
  it('hydrates guest storage, applies changes and recovers from missing storage', async () => {
    vi.mocked(getActiveProductsByIds).mockResolvedValue([product])
    const original = Storage.prototype.setItem
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage')
    })
    const hook = setup()
    await waitFor(() => expect(hook.result.current.syncStatus).toBe('idle'))
    act(() => hook.result.current.addItem(product, 2))
    expect(hook.result.current.summary.totalItems).toBe(2)
    expect(hook.result.current.syncStatus).toBe('error')
    set.mockImplementation(original)
    act(() => hook.result.current.retry())
    await waitFor(() => expect(hook.result.current.syncStatus).toBe('idle'))
    expect(readGuestCart().items[0].quantity).toBe(2)
  })
  it('keeps guest data after a failed merge, retries with max and isolates logout and UID changes', async () => {
    persistGuestCart([createCartItem(product, 3)])
    vi.mocked(getActiveProductsByIds).mockResolvedValue([product])
    const cloud = new Map<string, CartItem[]>([['alice', [createCartItem(product, 2)]]])
    vi.mocked(getCart).mockImplementation(async (uid) => ({
      userId: uid,
      items: cloud.get(uid) ?? [],
      updatedAt: new Date(),
    }))
    vi.mocked(updateCart)
      .mockImplementationOnce(async (uid, update) => {
        cloud.set(uid, update(cloud.get(uid) ?? []))
        throw new Error('lost ack')
      })
      .mockImplementation(async (uid, update) => {
        const items = update(cloud.get(uid) ?? [])
        cloud.set(uid, items)
        return items
      })
    const hook = setup(account('alice'))
    await waitFor(() => expect(hook.result.current.syncStatus).toBe('error'))
    expect(readGuestCart().items[0].quantity).toBe(3)
    act(() => hook.result.current.retry())
    await waitFor(() => expect(hook.result.current.syncStatus).toBe('idle'))
    expect(hook.result.current.summary.totalItems).toBe(3)
    expect(readGuestCart().items).toEqual([])
    hook.changeSession(account('bob'))
    expect(hook.result.current.items).toEqual([])
    await waitFor(() => expect(hook.result.current.syncStatus).toBe('idle'))
    expect(hook.result.current.items).toEqual([])
    hook.changeSession(guestAuth)
    await waitFor(() => expect(hook.result.current.syncStatus).toBe('idle'))
    expect(hook.result.current.items).toEqual([])
  })
  it('suppresses a previous UID response after changing accounts', async () => {
    let deliver: ((value: Awaited<ReturnType<typeof getCart>>) => void) | undefined
    vi.mocked(getCart).mockImplementation((uid) =>
      uid === 'slow'
        ? new Promise((resolve) => {
            deliver = resolve
          })
        : Promise.resolve(null),
    )
    const hook = setup(account('slow'))
    await waitFor(() => expect(getCart).toHaveBeenCalledWith('slow'))
    hook.changeSession(account('fast'))
    await waitFor(() => expect(hook.result.current.syncStatus).toBe('idle'))
    await act(async () =>
      deliver?.({ userId: 'slow', items: [createCartItem(product)], updatedAt: new Date() }),
    )
    expect(hook.result.current.items).toEqual([])
  })

  it('keeps the newer remote snapshot when a write completes with an older result', async () => {
    let receive: ((items: CartItem[]) => void) | undefined
    let complete: ((items: CartItem[]) => void) | undefined
    const remote = createCartItem(createMockProduct({ id: 'added-in-another-tab' }))
    vi.mocked(getCart).mockResolvedValue(null)
    vi.mocked(watchCart).mockImplementationOnce((_uid, callback) => {
      receive = callback
      return () => undefined
    })
    vi.mocked(updateCart).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          complete = resolve
        }),
    )
    const hook = setup(account('alice'))
    await waitFor(() => expect(hook.result.current.syncStatus).toBe('idle'))
    act(() => hook.result.current.addItem(product))
    await waitFor(() => expect(updateCart).toHaveBeenCalledTimes(1))
    act(() => receive?.([createCartItem(product), remote]))
    await act(async () => complete?.([createCartItem(product)]))
    expect(hook.result.current.items).toEqual([createCartItem(product), remote])
  })

  it('checks the confirmed cart after an expired write and ignores observations from the previous UID', async () => {
    let receive: ((items: CartItem[]) => void) | undefined
    const detach = vi.fn()
    vi.mocked(getCart).mockResolvedValue(null)
    vi.mocked(watchCart).mockImplementationOnce((_uid, callback) => {
      receive = callback
      return detach
    })
    vi.mocked(updateCart)
      .mockRejectedValueOnce(new Error('network'))
      .mockRejectedValueOnce(new Error('cart-write-expired'))
    const hook = setup(account('alice'))
    await waitFor(() => expect(hook.result.current.syncStatus).toBe('idle'))
    act(() => hook.result.current.addItem(product))
    await waitFor(() => expect(hook.result.current.syncStatus).toBe('error'))
    act(() => hook.result.current.retry())
    await waitFor(() => expect(hook.result.current.syncStatus).toBe('idle'))
    expect(hook.result.current.items).toEqual([])
    expect(hook.result.current.notice).toMatch(/reintento anterior/i)
    hook.changeSession(account('bob'))
    await waitFor(() => expect(hook.result.current.syncStatus).toBe('idle'))
    act(() => receive?.([createCartItem(product)]))
    expect(detach).toHaveBeenCalled()
    expect(hook.result.current.items).toEqual([])
  })
})
