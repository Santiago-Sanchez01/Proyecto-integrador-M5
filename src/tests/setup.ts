import '@testing-library/jest-dom/vitest'

import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { CART_STORAGE_KEY, LEGACY_CART_STORAGE_KEY } from '../constants/cart'
import { WISHLIST_KEY } from '../utils/wishlist-storage'

if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
}

afterEach(() => {
  cleanup()
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(CART_STORAGE_KEY)
    localStorage.removeItem(CART_STORAGE_KEY + ':merge')
    localStorage.removeItem(LEGACY_CART_STORAGE_KEY)
    localStorage.removeItem(WISHLIST_KEY)
    localStorage.removeItem(WISHLIST_KEY + ':merge')
  }
})
