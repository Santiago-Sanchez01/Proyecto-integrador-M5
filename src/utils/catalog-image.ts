export const IMAGE_LIMIT = 5 * 1024 * 1024
export const UPLOAD_SECONDS = 300
export const CATALOG_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export type CatalogImageMime = (typeof CATALOG_IMAGE_TYPES)[number]
export const validMime = (value: unknown): value is CatalogImageMime =>
  CATALOG_IMAGE_TYPES.some((mime) => mime === value)

export function matchesImageHeader(bytes: Uint8Array, type: CatalogImageMime) {
  if (type === 'image/jpeg') return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
  if (type === 'image/png')
    return [137, 80, 78, 71, 13, 10, 26, 10].every((byte, i) => byte === bytes[i])
  const tag = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to))
  return (
    tag(0, 4) === 'RIFF' && tag(8, 12) === 'WEBP' && ['VP8 ', 'VP8L', 'VP8X'].includes(tag(12, 16))
  )
}
