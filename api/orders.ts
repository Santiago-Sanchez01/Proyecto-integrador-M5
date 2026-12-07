import { checkoutAdmin } from '../server/firebase-admin.js'
import { createOrder, findCheckout } from '../server/orders.js'
import { orderHandler } from '../server/order-handler.js'

const handler = orderHandler(() => {
  const { auth, db } = checkoutAdmin()
  return {
    verifyToken: (token) => auth.verifyIdToken(token, true),
    create: (actor, input) => createOrder(db, actor, input),
    lookup: (actor, id) => findCheckout(db, actor.uid, id),
  }
}, true)

export default { fetch: handler }
