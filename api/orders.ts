import { checkoutAdmin } from '../server/firebase-admin.js'
import { createOrder } from '../server/orders.js'
import { orderHandler } from '../server/order-handler.js'

const handler = orderHandler(() => {
  const { auth, db } = checkoutAdmin()
  return {
    verifyToken: (token) => auth.verifyIdToken(token, true),
    create: (actor, input) => createOrder(db, actor, input),
  }
})

export default { fetch: handler }
