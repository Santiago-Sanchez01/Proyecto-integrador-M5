import { createContext, useContext } from 'react'

type Wishlist = {
  ids: string[]
  loading: boolean
  busy: boolean
  error: string | null
  notice: string | null
  retry: () => void
  toggle: (id: string) => void
}

export const WishlistContext = createContext<Wishlist | null>(null)

export function useWishlist() {
  const value = useContext(WishlistContext)
  if (!value) throw new Error('WishlistProvider is required')
  return value
}
