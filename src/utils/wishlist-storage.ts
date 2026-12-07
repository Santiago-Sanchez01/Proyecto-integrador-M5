import { wishlistIds } from '../reducers/wishlistReducer'

export const WISHLIST_KEY = 'comic-vault:wishlist:v1'
const mergeKey = WISHLIST_KEY + ':merge'

export function readGuestWishlist(): string[] {
  const raw = localStorage.getItem(WISHLIST_KEY)
  if (!raw) return []
  try {
    const value: unknown = JSON.parse(raw)
    return Array.isArray(value) ? wishlistIds(value) : []
  } catch {
    return []
  }
}

export function saveGuestWishlist(ids: string[]) {
  if (ids.length) localStorage.setItem(WISHLIST_KEY, JSON.stringify(ids))
  else localStorage.removeItem(WISHLIST_KEY)
}

export function claimGuestWishlist(uid: string, ids: string[]) {
  const snapshot = JSON.stringify(ids)
  const existing = localStorage.getItem(mergeKey)
  if (existing?.endsWith('\n' + snapshot) && existing !== uid + '\n' + snapshot) return false
  localStorage.setItem(mergeKey, uid + '\n' + snapshot)
  return true
}

export function clearMergedWishlist(uid: string, merged: string[]) {
  if (localStorage.getItem(mergeKey) !== uid + '\n' + JSON.stringify(merged)) return
  saveGuestWishlist(readGuestWishlist().filter((id) => !merged.includes(id)))
  localStorage.removeItem(mergeKey)
}
