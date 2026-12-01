const DATE_LOCALE = 'es-AR'
const DATE_TIME_ZONE = 'America/Argentina/Buenos_Aires'

function assertValidDate(date: Date): void {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new RangeError('Invalid date')
  }
}

export function formatDate(date: Date): string {
  assertValidDate(date)

  return new Intl.DateTimeFormat(DATE_LOCALE, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: DATE_TIME_ZONE,
  }).format(date)
}

export function formatDateTime(date: Date): string {
  assertValidDate(date)

  return new Intl.DateTimeFormat(DATE_LOCALE, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: DATE_TIME_ZONE,
  }).format(date)
}
