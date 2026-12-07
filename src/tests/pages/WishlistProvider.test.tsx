import { act, renderHook, waitFor } from '@testing-library/react'
import type { ContextType, ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthContext } from '../../contexts/auth-context'
import WishlistProvider from '../../contexts/WishlistProvider'
import { useWishlist } from '../../contexts/wishlist-context'
import { wishlistIds, wishlistReducer } from '../../reducers/wishlistReducer'
import { readGuestWishlist, saveGuestWishlist, WISHLIST_KEY } from '../../utils/wishlist-storage'
import { readWishlist, saveWishlistItems, watchWishlist } from '../../services/wishlist.service'
import { guestAuth } from '../test-auth'

vi.mock('../../services/wishlist.service', () => ({
  readWishlist: vi.fn(),
  saveWishlistItems: vi.fn(),
  watchWishlist: vi.fn(),
}))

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
  let current = initial
  const view = renderHook(useWishlist, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <AuthContext.Provider value={current}>
        <WishlistProvider>{children}</WishlistProvider>
      </AuthContext.Provider>
    ),
  })
  return {
    ...view,
    session(next: Auth) {
      current = next
      view.rerender()
    },
  }
}

afterEach(() => {
  localStorage.removeItem(WISHLIST_KEY)
  vi.resetAllMocks()
})

describe('wishlist reconciliation', () => {
  it('retains a guest item that cannot be merged because the account list is full', async () => {
    const ids = Array.from({ length: 60 }, (_, index) => 'saved-' + index)
    saveGuestWishlist(['guest-overflow'])
    vi.mocked(readWishlist).mockResolvedValue(ids)
    vi.mocked(watchWishlist).mockReturnValue(vi.fn())
    const view = setup(account('alice'))
    await waitFor(() => expect(view.result.current.error).toMatch(/liberá espacio/i))
    expect(view.result.current.ids).toHaveLength(60)
    expect(readGuestWishlist()).toEqual(['guest-overflow'])
    expect(saveWishlistItems).not.toHaveBeenCalled()
  })
  it('validates and deduplicates persisted IDs and persists guest toggles across mounts', async () => {
    expect(wishlistIds(['z', 'a', 'a', '../invalid', 3])).toEqual(['a', 'z'])
    expect(wishlistReducer(['a'], { id: 'a', saved: false })).toEqual([])
    localStorage.setItem(WISHLIST_KEY, '{not-json')
    const first = setup()
    await waitFor(() => expect(first.result.current.loading).toBe(false))
    act(() => first.result.current.toggle('guest-item'))
    expect(readGuestWishlist()).toEqual(['guest-item'])
    first.unmount()
    const second = setup()
    expect(second.result.current.ids).toEqual(['guest-item'])
  })

  it('isolates accounts and only removes guest IDs after the union is committed', async () => {
    saveGuestWishlist(['guest-item', 'shared'])
    vi.mocked(readWishlist)
      .mockResolvedValueOnce(['alice-only', 'shared'])
      .mockResolvedValueOnce(['bob-only'])
    vi.mocked(saveWishlistItems).mockResolvedValue()
    vi.mocked(watchWishlist).mockReturnValue(vi.fn())
    const view = setup(account('alice'))
    await waitFor(() =>
      expect(view.result.current.ids).toEqual(['alice-only', 'guest-item', 'shared']),
    )
    expect(saveWishlistItems).toHaveBeenCalledWith('alice', ['guest-item', 'shared'], true)
    expect(readGuestWishlist()).toEqual([])
    view.session(account('bob'))
    expect(view.result.current.ids).not.toContain('alice-only')
    await waitFor(() => expect(view.result.current.ids).toEqual(['bob-only']))
    expect(saveWishlistItems).toHaveBeenCalledTimes(1)
  })

  it('retains the guest draft on a failed merge and recovers using the same account', async () => {
    saveGuestWishlist(['draft'])
    vi.mocked(readWishlist).mockResolvedValue(['saved'])
    vi.mocked(saveWishlistItems)
      .mockRejectedValueOnce(new Error('unavailable'))
      .mockResolvedValueOnce(undefined)
    vi.mocked(watchWishlist).mockReturnValue(vi.fn())
    const view = setup(account('alice'))
    await waitFor(() => expect(view.result.current.error).toContain('Reintentá'))
    expect(readGuestWishlist()).toEqual(['draft'])
    act(() => view.result.current.retry())
    await waitFor(() => expect(view.result.current.ids).toEqual(['draft', 'saved']))
    expect(readGuestWishlist()).toEqual([])
  })

  it('preserves a newer server snapshot when an earlier write finishes', async () => {
    let receive: ((ids: string[]) => void) | undefined
    let finish: (() => void) | undefined
    vi.mocked(readWishlist).mockResolvedValue(['already-saved'])
    vi.mocked(watchWishlist).mockImplementation((_uid, listener) => {
      receive = listener
      return vi.fn()
    })
    vi.mocked(saveWishlistItems).mockReturnValue(new Promise<void>((resolve) => (finish = resolve)))

    const view = setup(account('alice'))
    await waitFor(() => expect(view.result.current.ids).toEqual(['already-saved']))
    act(() => view.result.current.toggle('new-item'))
    await waitFor(() => expect(saveWishlistItems).toHaveBeenCalledWith('alice', ['new-item'], true))
    act(() => receive?.(['already-saved', 'from-another-tab']))
    await act(async () => finish?.())
    expect(view.result.current.busy).toBe(false)
    expect(view.result.current.ids).toEqual(['already-saved', 'from-another-tab'])
  })

  it('does not retry another account’s pending guest merge after remount', async () => {
    saveGuestWishlist(['draft'])
    vi.mocked(readWishlist).mockResolvedValue(['remote'])
    vi.mocked(saveWishlistItems).mockRejectedValueOnce(new Error('offline'))
    vi.mocked(watchWishlist).mockReturnValue(vi.fn())
    const alice = setup(account('alice'))
    await waitFor(() => expect(alice.result.current.error).toContain('Reintentá'))
    alice.unmount()
    const bob = setup(account('bob'))
    await waitFor(() => expect(bob.result.current.ids).toEqual(['remote']))
    expect(saveWishlistItems).toHaveBeenCalledTimes(1)
    expect(readGuestWishlist()).toEqual(['draft'])
  })
})
