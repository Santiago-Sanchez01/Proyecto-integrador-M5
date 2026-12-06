import { serveCatalogMedia } from '../../server/catalog-media.js'
import { r2Catalog } from '../../server/r2-catalog.js'

export default { fetch: serveCatalogMedia(r2Catalog, 'name') }
