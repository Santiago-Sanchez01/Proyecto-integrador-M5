import { adminHandler } from '../../server/admin-handler.js'
import { saveCatalogProduct } from '../../server/admin-products.js'

export default {
  fetch: adminHandler('POST', (body, actor, { db }) => saveCatalogProduct(db, actor.uid, body)),
}
