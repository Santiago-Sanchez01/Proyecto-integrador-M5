import { checkoutAdmin } from '../server/firebase-admin'
import { createOrder } from '../server/orders'
import { orderHandler } from '../server/order-handler'

const handler = orderHandler(() => {
  const { auth, db } = checkoutAdmin()
  return {
    verifyToken: (token) => auth.verifyIdToken(token, true),
    create: (actor, input) => createOrder(db, actor, input),
  }
})

export default { fetch: handler }
