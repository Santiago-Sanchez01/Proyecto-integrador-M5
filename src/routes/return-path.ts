const allowedPaths = new Set(['/account', '/checkout', '/orders', '/admin'])

export function safeReturnPath(value: unknown): string {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    value.includes('\\') ||
    [...value].some((character) => character.charCodeAt(0) <= 32) ||
    value.startsWith('//')
  )
    return '/account'
  const pathname = value.split(/[?#]/)[0]
  return allowedPaths.has(pathname) || /^\/orders\/[a-zA-Z0-9_-]+$/.test(pathname)
    ? value
    : '/account'
}
