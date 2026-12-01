import { PRODUCT_CATEGORIES, SUBCATEGORIES_BY_CATEGORY } from '../constants/categories'
import type { ProductFilter } from '../services/product.service'
import { normalizeSearchText } from './search.utils'

export function readCatalogFilter(params: URLSearchParams): ProductFilter | undefined {
  const prefix = normalizeSearchText(params.get('q') ?? '').slice(0, 200)
  if (prefix) return { by: 'prefix', value: prefix }
  const keys = ['character', 'collection', 'publisher'] as const
  for (const by of keys) {
    const value = params.get(by)?.trim().slice(0, 200)
    if (value) return { by, value }
  }
  if (params.get('featured') === '1') return { by: 'featured' }
  const category = Object.values(PRODUCT_CATEGORIES).find(
    (value) => value === params.get('category'),
  )
  if (category) {
    const subcategory = SUBCATEGORIES_BY_CATEGORY[category].find(
      (value) => value === params.get('subcategory'),
    )
    return { by: 'category', category, ...(subcategory ? { subcategory } : {}) }
  }
}

export function catalogUrl(params: Record<string, string>) {
  return '/shop?' + new URLSearchParams(params).toString()
}
