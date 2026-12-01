import { describe, expect, it } from 'vitest'

import {
  PRODUCT_CATEGORIES,
  COMIC_SUBCATEGORIES,
  COLLECTIBLE_SUBCATEGORIES,
  MERCHANDISING_SUBCATEGORIES,
  CATEGORY_LABELS,
  SUBCATEGORIES_BY_CATEGORY,
} from '../../constants/categories'

describe('Category constants', () => {
  it('defines the three main product categories', () => {
    expect(PRODUCT_CATEGORIES).toEqual({
      COMICS: 'comics',
      COLLECTIBLES: 'collectibles',
      MERCHANDISING: 'merchandising',
    })
  })

  it('defines the supported comic subcategories', () => {
    expect(COMIC_SUBCATEGORIES).toEqual([
      'single-issues',
      'trade-paperbacks',
      'hardcovers',
      'omnibus',
      'deluxe-editions',
      'manga',
    ])
  })

  it('defines the supported collectible subcategories', () => {
    expect(COLLECTIBLE_SUBCATEGORIES).toEqual([
      'action-figures',
      'statues',
      'funko-pop',
      'limited-editions',
      'replicas',
    ])
  })

  it('defines the supported merchandising subcategories', () => {
    expect(MERCHANDISING_SUBCATEGORIES).toEqual(['apparel', 'accessories', 'posters', 'home'])
  })

  it('defines Spanish labels for all categories', () => {
    expect(CATEGORY_LABELS).toEqual({
      comics: 'Cómics',
      collectibles: 'Coleccionables',
      merchandising: 'Merchandising',
    })
  })

  it('maps each category to its corresponding subcategories', () => {
    expect(SUBCATEGORIES_BY_CATEGORY).toEqual({
      comics: COMIC_SUBCATEGORIES,
      collectibles: COLLECTIBLE_SUBCATEGORIES,
      merchandising: MERCHANDISING_SUBCATEGORIES,
    })
  })

  it('provides labels for every supported category', () => {
    expect(Object.keys(CATEGORY_LABELS).sort()).toEqual(Object.values(PRODUCT_CATEGORIES).sort())
  })

  it('defines unique subcategory identifiers', () => {
    const subcategories = [
      ...COMIC_SUBCATEGORIES,
      ...COLLECTIBLE_SUBCATEGORIES,
      ...MERCHANDISING_SUBCATEGORIES,
    ]

    expect(new Set(subcategories).size).toBe(subcategories.length)
  })

  it('uses URL-friendly category and subcategory identifiers', () => {
    const identifiers = [
      ...Object.values(PRODUCT_CATEGORIES),
      ...COMIC_SUBCATEGORIES,
      ...COLLECTIBLE_SUBCATEGORIES,
      ...MERCHANDISING_SUBCATEGORIES,
    ]

    for (const identifier of identifiers) {
      expect(identifier).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    }
  })
})
