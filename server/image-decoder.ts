import sharp from 'sharp'
import { matchesImageHeader, PUBLISHED_IMAGE_LIMIT } from '../src/utils/catalog-image.js'
import type { CatalogImageMime } from '../src/utils/catalog-image.js'
import { OrderError } from './order-errors.js'

const MAX_SIDE = 4096
const MAX_PIXELS = 8_000_000
const formats: Record<CatalogImageMime, string> = {
  'image/jpeg': 'jpeg',
  'image/png': 'png',
  'image/webp': 'webp',
}

export async function optimizeCatalogImage(bytes: Uint8Array, mime: CatalogImageMime) {
  try {
    if (!matchesImageHeader(bytes.subarray(0, 16), mime)) throw new Error('format')
    const image = sharp(bytes, {
      failOn: 'warning',
      limitInputPixels: MAX_PIXELS,
      unlimited: false,
    })
    const { format, width, height, pages } = await image.metadata()
    if (
      format !== formats[mime] ||
      !width ||
      !height ||
      width > MAX_SIDE ||
      height > MAX_SIDE ||
      width * height > MAX_PIXELS ||
      (pages ?? 1) !== 1 ||
      (mime === 'image/png' && hasPngAnimation(bytes))
    )
      throw new Error('limits')
    // Sharp strips EXIF, GPS, XMP and other metadata unless explicitly retained.
    for (const side of [2048, 1280]) {
      const published = await image
        .clone()
        .timeout({ seconds: 5 })
        .autoOrient()
        .resize({ width: side, height: side, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer()
      if (published.length <= PUBLISHED_IMAGE_LIMIT) return published
    }
    throw new Error('output size')
  } catch {
    throw new OrderError(422, 'invalid-image-content')
  }
}

// libvips can flatten an APNG to its first frame. Inspect PNG chunk types too.
function hasPngAnimation(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  for (let offset = 8; offset + 12 <= bytes.length;) {
    const length = view.getUint32(offset)
    if (view.getUint32(offset + 4) === 0x6163544c) return true
    offset += length + 12
  }
  return false
}
