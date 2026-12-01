import { describe, expect, it } from 'vitest'

import { formatDate, formatDateTime } from '../../utils/date.utils'

describe('formatDate', () => {
  it('formats dates using the Argentine date format', () => {
    const date = new Date('2026-11-30T15:00:00Z')

    expect(formatDate(date)).toBe('30/11/2026')
  })

  it('preserves leading zeros in days and months', () => {
    const date = new Date('2026-01-05T15:00:00Z')

    expect(formatDate(date)).toBe('05/01/2026')
  })

  it('handles the previous day in Argentina', () => {
    const date = new Date('2026-12-01T01:30:00Z')

    expect(formatDate(date)).toBe('30/11/2026')
  })

  it('handles the previous year in Argentina', () => {
    const date = new Date('2027-01-01T01:00:00Z')

    expect(formatDate(date)).toBe('31/12/2026')
  })

  it('formats leap-year dates correctly', () => {
    const date = new Date('2024-02-29T15:00:00Z')

    expect(formatDate(date)).toBe('29/02/2024')
  })

  it('rejects invalid dates', () => {
    expect(() => formatDate(new Date(NaN))).toThrow('Invalid date')
  })

  it('rejects values that are not Date instances', () => {
    const invalidDate = '2026-11-30' as unknown as Date

    expect(() => formatDate(invalidDate)).toThrow('Invalid date')
  })

  it('does not mutate the original date', () => {
    const date = new Date('2026-11-30T15:00:00Z')
    const originalTimestamp = date.getTime()

    formatDate(date)

    expect(date.getTime()).toBe(originalTimestamp)
  })
})

describe('formatDateTime', () => {
  it('formats date and time in Argentina', () => {
    const date = new Date('2026-11-30T15:30:00Z')
    const result = formatDateTime(date)

    expect(result).toContain('30/11/2026')
    expect(result).toContain('12:30')
  })

  it('uses a 24-hour clock', () => {
    const date = new Date('2026-11-30T22:45:00Z')

    expect(formatDateTime(date)).toContain('19:45')
  })

  it('formats midnight as 00:00', () => {
    const date = new Date('2026-11-30T03:00:00Z')

    expect(formatDateTime(date)).toContain('00:00')
  })

  it('handles the previous day in Argentina', () => {
    const date = new Date('2026-12-01T01:30:00Z')
    const result = formatDateTime(date)

    expect(result).toContain('30/11/2026')
    expect(result).toContain('22:30')
  })

  it('preserves leading zeros in hours and minutes', () => {
    const date = new Date('2026-11-30T07:05:00Z')

    expect(formatDateTime(date)).toContain('04:05')
  })

  it('rejects invalid dates', () => {
    expect(() => formatDateTime(new Date(NaN))).toThrow('Invalid date')
  })

  it('does not mutate the original date', () => {
    const date = new Date('2026-11-30T15:30:00Z')
    const originalTimestamp = date.getTime()

    formatDateTime(date)

    expect(date.getTime()).toBe(originalTimestamp)
  })
})
