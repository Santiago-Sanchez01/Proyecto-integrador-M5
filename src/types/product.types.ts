import type {
  PRODUCT_CATEGORIES,
  COMIC_SUBCATEGORIES,
  COLLECTIBLE_SUBCATEGORIES,
  MERCHANDISING_SUBCATEGORIES,
} from '../constants/categories.js'

import type { BaseEntity, Currency, EntityId, ProductImage } from './common.types.js'

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[keyof typeof PRODUCT_CATEGORIES]

export type ComicSubcategory = (typeof COMIC_SUBCATEGORIES)[number]

export type CollectibleSubcategory = (typeof COLLECTIBLE_SUBCATEGORIES)[number]

export type MerchandisingSubcategory = (typeof MERCHANDISING_SUBCATEGORIES)[number]

export type ProductSubcategory =
  ComicSubcategory | CollectibleSubcategory | MerchandisingSubcategory

export interface BaseProduct extends BaseEntity {
  name: string
  nameNormalized: string
  description: string
  priceInCents: number
  currency: Currency
  stock: number
  images: ProductImage[]
  franchise: string
  brand: string
  characterIds: EntityId[]
  collectionIds: EntityId[]
  featured: boolean
  active: boolean
}

export interface ComicSpecifications {
  publisher: string
  authors: string[]
  artists: string[]
  language: string
  pageCount?: number
  isbn?: string
  publicationYear?: number
}

export interface CollectibleSpecifications {
  manufacturer: string
  material?: string
  scale?: string
  heightCm?: number
  limitedEdition?: boolean
  editionSize?: number
}

export interface MerchandisingSpecifications {
  material?: string
  size?: string
  color?: string
}

export interface ComicProduct extends BaseProduct {
  category: 'comics'
  subcategory: ComicSubcategory
  specifications: ComicSpecifications
}

export interface CollectibleProduct extends BaseProduct {
  category: 'collectibles'
  subcategory: CollectibleSubcategory
  specifications: CollectibleSpecifications
}

export interface MerchandisingProduct extends BaseProduct {
  category: 'merchandising'
  subcategory: MerchandisingSubcategory
  specifications: MerchandisingSpecifications
}

export type Product = ComicProduct | CollectibleProduct | MerchandisingProduct
