import { describe, expect, it } from 'vitest'

import { normalizeSearchText } from '../../utils/search.utils'

describe('normalizeSearchText', () => {
  it.each([
    ['BATMAN', 'batman'],
    ['Spider-Man', 'spider-man'],
    ['CÓMICS', 'comics'],
    ['Edición Limitada', 'edicion limitada'],
    ['Muñeco', 'muneco'],
    ['ÁÉÍÓÚ', 'aeiou'],
    ['Ü', 'u'],
    ['  Batman  ', 'batman'],
    ['Batman   Deluxe', 'batman deluxe'],
    ['Batman\tDeluxe', 'batman deluxe'],
    ['Batman\nDeluxe', 'batman deluxe'],
    ['  CÓMICS   EDICIÓN DELUXE  ', 'comics edicion deluxe'],
    ['', ''],
    ['   ', ''],
    ['\t\n', ''],
    ['Batman: Año 1', 'batman: ano 1'],
    ['Marvel 2026', 'marvel 2026'],
    ['Funko Pop! #001', 'funko pop! #001'],
    ['Cafe\u0301', 'cafe'],
    ['Batman 🦇', 'batman 🦇'],
  ])('normalizes "%s" to "%s"', (input, expected) => {
    expect(normalizeSearchText(input)).toBe(expected)
  })

  it('produces the same result for equivalent Unicode strings', () => {
    const composed = 'Cómics'
    const decomposed = 'Co\u0301mics'

    expect(normalizeSearchText(composed)).toBe(normalizeSearchText(decomposed))
  })

  it('is idempotent', () => {
    const input = '  CÓMICS   EDICIÓN DELUXE  '
    const normalized = normalizeSearchText(input)

    expect(normalizeSearchText(normalized)).toBe(normalized)
  })

  it('supports normalized prefix matching', () => {
    const productName = normalizeSearchText('Cómics de Batman: Edición Deluxe')

    const searchTerm = normalizeSearchText('  CÓMICS DE  ')

    expect(productName.startsWith(searchTerm)).toBe(true)
  })
})
