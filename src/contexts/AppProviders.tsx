import type { ReactNode } from 'react'
import AuthProvider from './AuthProvider'
import CartProvider from './CartProvider'
import WishlistProvider from './WishlistProvider'

export default function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <CartProvider>
        <WishlistProvider>{children}</WishlistProvider>
      </CartProvider>
    </AuthProvider>
  )
}
