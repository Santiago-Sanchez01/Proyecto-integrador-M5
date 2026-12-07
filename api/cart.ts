import { authenticatedJsonHandler } from '../server/admin-handler.js'
import { checkoutAdmin } from '../server/firebase-admin.js'
import { writeCart } from '../server/cart.js'
import { CART_BODY_LIMIT } from '../src/utils/cart-write.js'

export default {
  fetch: authenticatedJsonHandler(
    'PATCH',
    (body, actor, { db }) => writeCart(db, actor.uid, body),
    checkoutAdmin,
    { admin: false, limit: CART_BODY_LIMIT },
  ),
}
