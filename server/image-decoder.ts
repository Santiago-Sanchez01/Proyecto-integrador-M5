import sharp from 'sharp'
import { matchesImageHeader } from '../src/utils/catalog-image.js'
import type { CatalogImageMime } from '../src/utils/catalog-image.js'
import { OrderError } from './order-errors.js'

const MAX_SIDE = 4096
const MAX_PIXELS = 8_000_000
const formats: Record<CatalogImageMime, string> = {
  'image/jpeg': 'jpeg',
  'image/png': 'png',
  'image/webp': 'webp',
}

export async function validateCatalogPixels(bytes: Uint8Array, mime: CatalogImageMime) {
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
      (pages ?? 1) !== 1
    )
      throw new Error('limits')
    await image.timeout({ seconds: 5 }).raw({ depth: 'uchar' }).toBuffer()
  } catch {
    throw new OrderError(422, 'invalid-image-content')
  }
}
