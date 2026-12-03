import { CATEGORY_LABELS, SUBCATEGORIES_BY_CATEGORY } from '../constants/categories'
import { readProductFields } from '../data/documents'
import type { Product, ProductCategory, ProductImage } from '../types'
import { normalizeSearchText } from './search.utils'

export const productSpecFields = {
  comics: [
    ['publisher', 'Editorial', true],
    ['authors', 'Autores separados por coma', false],
    ['artists', 'Artistas separados por coma', false],
    ['language', 'Idioma', true],
    ['pageCount', 'Páginas', false],
    ['isbn', 'ISBN', false],
    ['publicationYear', 'Año de publicación', false],
  ],
  collectibles: [
    ['manufacturer', 'Fabricante', true],
    ['material', 'Material', false],
    ['scale', 'Escala', false],
    ['heightCm', 'Altura en cm', false],
    ['editionSize', 'Tamaño de edición', false],
  ],
  merchandising: [
    ['material', 'Material', false],
    ['size', 'Tamaño', false],
    ['color', 'Color', false],
  ],
} as const

export function parseAdminProduct(
  form: FormData,
  category: ProductCategory,
  images: ProductImage[],
  previous?: Product,
  productId = previous?.id ?? crypto.randomUUID(),
): Product {
  const str = (name: string) => String(form.get(name) ?? '').trim()
  const optional = (name: string) => str(name) || undefined
  const integer = (name: string) => (str(name) ? Number(str(name)) : Number.NaN)
  const optionalNumber = (name: string) => (str(name) ? Number(str(name)) : undefined)
  const list = (name: string) =>
    str(name)
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean)
  const name = str('name')
  const price = str('price')
  const parts = /^(\d{1,8})(?:[.,](\d{1,2}))?$/.exec(price)
  const priceInCents = parts
    ? Number(parts[1]) * 100 + Number((parts[2] ?? '').padEnd(2, '0'))
    : Number.NaN
  const now = new Date()
  const base = {
    id: productId,
    createdAt: previous?.createdAt ?? now,
    updatedAt: previous?.updatedAt ?? now,
    name,
    nameNormalized: normalizeSearchText(name),
    description: str('description'),
    priceInCents,
    currency: 'ARS' as const,
    stock: integer('stock'),
    images,
    franchise: str('franchise'),
    brand: str('brand'),
    featured: form.has('featured'),
    active: form.has('active'),
    characterIds: list('characterIds'),
    collectionIds: list('collectionIds'),
  }
  const subcategory = str('subcategory')
  const validate = (value: Product) => {
    readProductFields(value)
    return value
  }
  if (category === 'comics') {
    const sub = SUBCATEGORIES_BY_CATEGORY.comics.find((value) => value === subcategory)
    if (!sub) throw new Error('Categoría inválida')
    return validate({
      ...base,
      category,
      subcategory: sub,
      specifications: {
        publisher: str('publisher'),
        authors: list('authors'),
        artists: list('artists'),
        language: str('language'),
        pageCount: optionalNumber('pageCount'),
        isbn: optional('isbn'),
        publicationYear: optionalNumber('publicationYear'),
      },
    })
  }
  if (category === 'collectibles') {
    const sub = SUBCATEGORIES_BY_CATEGORY.collectibles.find((value) => value === subcategory)
    if (!sub) throw new Error('Categoría inválida')
    return validate({
      ...base,
      category,
      subcategory: sub,
      specifications: {
        manufacturer: str('manufacturer'),
        material: optional('material'),
        scale: optional('scale'),
        heightCm: optionalNumber('heightCm'),
        limitedEdition: form.has('limitedEdition'),
        editionSize: optionalNumber('editionSize'),
      },
    })
  }
  const sub = SUBCATEGORIES_BY_CATEGORY.merchandising.find((value) => value === subcategory)
  if (!sub) throw new Error('Categoría inválida')
  return validate({
    ...base,
    category,
    subcategory: sub,
    specifications: {
      material: optional('material'),
      size: optional('size'),
      color: optional('color'),
    },
  })
}
export const availableCategories = Object.entries(CATEGORY_LABELS)
