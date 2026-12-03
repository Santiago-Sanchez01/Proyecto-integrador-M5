import { adminHandler } from '../../../server/admin-handler.js'
import { finishUpload } from '../../../server/catalog-uploads.js'
import { s3Catalog } from '../../../server/s3-catalog.js'
import { demoCatalog } from '../../../server/demo-catalog.js'
export default {
  fetch: adminHandler('POST', (body, actor, { db }) =>
    finishUpload(
      db,
      process.env.FIREBASE_CHECKOUT_USE_EMULATORS === 'true' ? demoCatalog : s3Catalog(),
      actor.uid,
      body,
    ),
  ),
}
