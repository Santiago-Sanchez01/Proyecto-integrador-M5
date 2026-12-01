import { createContext, useContext } from 'react'
import type { Product } from '../types'
import type { ProductFilter } from '../services/product.service'

export interface ProductsValue {
  products: Product[]
  status: 'loading' | 'ready' | 'error'
  error: unknown
  filter?: ProductFilter
  page: number
  hasNext: boolean
  next: () => void
  previous: () => void
  retry: () => void
}

export const ProductsContext = createContext<ProductsValue | null>(null)
export function useProducts() {
  const value = useContext(ProductsContext)
  if (!value) throw new Error('ProductsProvider is required')
  return value
}
