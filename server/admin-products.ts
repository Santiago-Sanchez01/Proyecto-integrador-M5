import type { Firestore } from 'firebase-admin/firestore'
import { FieldValue, Timestamp } from 'firebase-admin/firestore'
import { readProductFields } from '../src/data/documents.js'
import { documentId, record } from '../src/utils/checkout-validation.js'
import { OrderError } from './order-errors.js'
import { CATALOG_MEDIA_ROUTE, publishedImage, uploadId } from '../src/utils/catalog-image.js'

const fields = [
  'name',
  'nameNormalized',
  'description',
  'priceInCents',
  'currency',
  'stock',
  'images',
  'franchise',
  'brand',
  'characterIds',
  'collectionIds',
  'featured',
  'active',
  'category',
  'subcategory',
  'specifications',
]
const specs = {
  comics: ['publisher', 'authors', 'artists', 'language', 'pageCount', 'isbn', 'publicationYear'],
  collectibles: ['manufacturer', 'material', 'scale', 'heightCm', 'limitedEdition', 'editionSize'],
  merchandising: ['material', 'size', 'color'],
}
function revisionMatches(value: unknown, current: unknown, stock: unknown) {
  return (
    record(value) &&
    Object.keys(value).length === 3 &&
    current instanceof Timestamp &&
    value.seconds === current.seconds &&
    value.nanoseconds === current.nanoseconds &&
    value.stock === stock
  )
}
export async function saveCatalogProduct(db: Firestore, uid: string, body: unknown) {
  if (
    !record(body) ||
    Object.keys(body).length !== 3 ||
    !documentId(body.id) ||
    !record(body.fields)
  )
    throw new OrderError(400, 'invalid-product')
  const payload = body.fields
  if (
    Object.keys(payload).length !== fields.length ||
    !fields.every((key) => Object.prototype.hasOwnProperty.call(payload, key))
  )
    throw new OrderError(400, 'invalid-product')
  let product: ReturnType<typeof readProductFields>
  try {
    product = readProductFields(payload)
  } catch {
    throw new OrderError(400, 'invalid-product')
  }
  if (
    !Object.keys(product.specifications).every((key) => specs[product.category].includes(key)) ||
    product.images.some((image) =>
      Object.keys(image).some((key) => !['url', 'alt', 'storageKey'].includes(key)),
    )
  )
    throw new OrderError(400, 'invalid-product')
  const ref = db.collection('products').doc(body.id)
  const revision = body.revision
  await db.runTransaction(async (tx) => {
    const prior = await tx.get(ref)
    if (revision === null && prior.exists) throw new OrderError(409, 'conflict')
    if (
      revision !== null &&
      (!prior.exists || !revisionMatches(revision, prior.get('updatedAt'), prior.get('stock')))
    )
      throw new OrderError(409, 'conflict')
    const before = prior.exists ? readProductFields(prior.data()).images : []
    for (const image of product.images) {
      const attached = before.some(
        (item) => item.url === image.url && item.storageKey === image.storageKey,
      )
      const key = image.storageKey
      if (key?.startsWith('published/') || key?.startsWith('catalog/managed/')) {
        const filename = key.slice('published/'.length)
        const managed = key.startsWith('published/')
        const id = managed ? publishedImage(filename)?.id : key.slice('catalog/managed/'.length)
        if (!uploadId(id) || (managed && image.url !== CATALOG_MEDIA_ROUTE + '/' + filename))
          throw new OrderError(422, 'invalid-media-reference')
        const media = await tx.get(db.collection('catalogMedia').doc(id))
        if (
          !media.exists ||
          (managed && media.get('provider') !== 'r2') ||
          media.get('storageKey') !== image.storageKey ||
          media.get('url') !== image.url ||
          media.get('productId') !== ref.id ||
          (!attached && media.get('uid') !== uid)
        )
          throw new OrderError(422, 'invalid-media-reference')
      } else if (!attached && (image.url !== '/images/catalog-placeholder.svg' || image.storageKey))
        throw new OrderError(422, 'invalid-media-reference')
    }
    const updatedAt = FieldValue.serverTimestamp()
    if (prior.exists) tx.update(ref, { ...product, updatedAt })
    else tx.create(ref, { ...product, createdAt: updatedAt, updatedAt })
  })
  return { saved: true }
}
