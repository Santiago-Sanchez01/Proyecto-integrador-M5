import { adminHandler } from '../../server/admin-handler.js'
import { OrderError } from '../../server/order-errors.js'
import { transitionOrder } from '../../server/orders.js'
import { ORDER_STATUSES } from '../../src/constants/orders.js'
import { record, documentId } from '../../src/utils/checkout-validation.js'

export default {
  fetch: adminHandler('PATCH', async (body, actor, { db }) => {
    if (!record(body) || Object.keys(body).length !== 2 || !documentId(body.orderId))
      throw new OrderError(400, 'invalid-request')
    const status = Object.values(ORDER_STATUSES).find((value) => value === body.status)
    if (!status) throw new OrderError(400, 'invalid-request')
    await transitionOrder(db, actor, body.orderId, status)
    return { status }
  }),
}
