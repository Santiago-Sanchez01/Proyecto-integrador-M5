import { render, type RenderOptions } from '@testing-library/react'

import type { ReactElement, ReactNode } from 'react'

import { MemoryRouter } from 'react-router-dom'
import { AuthContext } from '../contexts/auth-context'
import CartProvider from '../contexts/CartProvider'
import CartOverlay from '../components/cart/CartOverlay'
import WishlistProvider from '../contexts/WishlistProvider'
import { guestAuth } from './test-auth'

interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  initialEntries?: string[]
}

function renderWithProviders(ui: ReactElement, options: CustomRenderOptions = {}) {
  const { initialEntries = ['/'], ...renderOptions } = options

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <MemoryRouter initialEntries={initialEntries}>
        <AuthContext.Provider value={guestAuth}>
          <CartProvider>
            <WishlistProvider>{children}</WishlistProvider>
            <CartOverlay />
          </CartProvider>
        </AuthContext.Provider>
      </MemoryRouter>
    )
  }

  return render(ui, {
    ...renderOptions,
    wrapper: Wrapper,
  })
}

export { renderWithProviders }
