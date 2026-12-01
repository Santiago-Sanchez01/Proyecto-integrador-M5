export const PRODUCT_CATEGORIES = {
  COMICS: 'comics',
  COLLECTIBLES: 'collectibles',
  MERCHANDISING: 'merchandising',
} as const

export const COMIC_SUBCATEGORIES = [
  'single-issues',
  'trade-paperbacks',
  'hardcovers',
  'omnibus',
  'deluxe-editions',
  'manga',
] as const

export const COLLECTIBLE_SUBCATEGORIES = [
  'action-figures',
  'statues',
  'funko-pop',
  'limited-editions',
  'replicas',
] as const

export const MERCHANDISING_SUBCATEGORIES = ['apparel', 'accessories', 'posters', 'home'] as const

export const CATEGORY_LABELS = {
  [PRODUCT_CATEGORIES.COMICS]: 'Cómics',
  [PRODUCT_CATEGORIES.COLLECTIBLES]: 'Coleccionables',
  [PRODUCT_CATEGORIES.MERCHANDISING]: 'Merchandising',
} as const

export const SUBCATEGORIES_BY_CATEGORY = {
  [PRODUCT_CATEGORIES.COMICS]: COMIC_SUBCATEGORIES,
  [PRODUCT_CATEGORIES.COLLECTIBLES]: COLLECTIBLE_SUBCATEGORIES,
  [PRODUCT_CATEGORIES.MERCHANDISING]: MERCHANDISING_SUBCATEGORIES,
} as const
