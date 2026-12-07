export const WISHLIST_LIMIT = 60
export const wishlistId = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(value)

export function wishlistIds(values: readonly unknown[]): string[] {
  return [...new Set(values.filter(wishlistId))].sort().slice(0, WISHLIST_LIMIT)
}

type WishlistAction = { id: string; saved: boolean }

export function wishlistReducer(ids: string[], { id, saved }: WishlistAction): string[] {
  if (!wishlistId(id) || saved === ids.includes(id)) return ids
  if (!saved) return ids.filter((item) => item !== id)
  return ids.length < WISHLIST_LIMIT ? wishlistIds([...ids, id]) : ids
}
