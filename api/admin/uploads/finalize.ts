import { adminHandler } from '../../../server/admin-handler.js'
import { catalogUploadAccess, finishUpload } from '../../../server/catalog-uploads.js'
import { r2Catalog } from '../../../server/r2-catalog.js'
import { demoCatalog } from '../../../server/demo-catalog.js'
export default {
  fetch: adminHandler('POST', (body, actor, { db }) => {
    const demo = process.env.FIREBASE_CHECKOUT_USE_EMULATORS === 'true'
    const scope = demo ? {} : catalogUploadAccess(actor.uid)
    return finishUpload(db, demo ? demoCatalog : r2Catalog(), actor.uid, body, scope)
  }),
}
