import { useCallback, useMemo, useReducer, useState } from 'react'
import type { ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { listProducts } from '../services/product.service'
import type { ProductCursor, ProductFilter } from '../services/product.service'
import { createRequestCache, useRequest } from '../hooks/useRequest'
import { readCatalogFilter } from '../utils/catalog-query'
import { ProductsContext } from './products-context'

const fetchPage = createRequestCache<Awaited<ReturnType<typeof listProducts>>>()
const firstPage = [undefined]

function pagination(
  cursors: (ProductCursor | undefined)[],
  action: { next: ProductCursor } | 'previous' | 'reset',
) {
  if (action === 'reset') return firstPage
  if (action === 'previous') return cursors.length > 1 ? cursors.slice(0, -1) : cursors
  return cursors[cursors.length - 1] === action.next ? cursors : [...cursors, action.next]
}

function ProductQuery({
  children,
  filter,
  filterKey,
}: {
  children: ReactNode
  filter?: ProductFilter
  filterKey: string
}) {
  const [cursors, dispatch] = useReducer(pagination, firstPage)
  const [previousKey, setPreviousKey] = useState(filterKey)
  if (previousKey !== filterKey) {
    setPreviousKey(filterKey)
    dispatch('reset')
  }
  const cursor = cursors[cursors.length - 1]
  const key = JSON.stringify([filterKey, cursor?.snapshot.id])
  const request = useCallback(
    (requestKey: string) => fetchPage(requestKey, () => listProducts(filter, cursor)),
    [filter, cursor],
  )
  const { state, retry } = useRequest(key, request)
  const data = state.status === 'ready' ? state.data : null
  const nextCursor = data?.nextCursor
  return (
    <ProductsContext.Provider
      value={{
        products: data?.products ?? [],
        status: state.status,
        error: state.status === 'error' ? state.error : null,
        filter,
        page: cursors.length,
        hasNext: Boolean(nextCursor),
        retry,
        next: () => {
          if (nextCursor) dispatch({ next: nextCursor })
        },
        previous: () => {
          if (cursors.length > 1) dispatch('previous')
        },
      }}
    >
      {children}
    </ProductsContext.Provider>
  )
}

export default function ProductsProvider({ children }: { children: ReactNode }) {
  const [params] = useSearchParams()
  const filter = useMemo(() => readCatalogFilter(params), [params])
  const filterKey = JSON.stringify(filter ?? null)
  return (
    <ProductQuery filterKey={filterKey} filter={filter}>
      {children}
    </ProductQuery>
  )
}
