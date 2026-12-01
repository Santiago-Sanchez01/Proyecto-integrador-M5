import { collection, limit, orderBy, query, where } from 'firebase/firestore'
import { db } from '../config/firebase'
import { ORDER_STATUSES } from '../constants/orders'
import { readOrder, validId } from '../data/documents'
import {
  DataServiceError,
  readMany,
  readOne,
  requireUser,
  runDataOperation,
} from '../data/firestore'
import type { CreateOrderInput, OrderFilters, OrderStatus, UpdateOrderStatusInput } from '../types'

const orders = () => collection(db, 'orders')
const ORDER_LIST_LIMIT = 50

export interface PrivilegedOrderGateway {
  create(input: CreateOrderInput): Promise<{ orderId: string }>
  updateStatus(input: UpdateOrderStatusInput): Promise<{ orderId: string; status: OrderStatus }>
}

export const getOrder = (id: string) =>
  runDataOperation(() => {
    requireUser()
    return readOne(orders(), id, readOrder)
  })

export const listMyOrders = () =>
  runDataOperation(() => {
    const { uid } = requireUser()
    return readMany(
      query(
        orders(),
        where('userId', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(ORDER_LIST_LIMIT),
      ),
      readOrder,
    )
  })

export const listAdminOrders = (filters: OrderFilters = {}) =>
  runDataOperation(async () => {
    const user = requireUser()
    if ((await user.getIdTokenResult()).claims.admin !== true)
      throw new DataServiceError('permission-denied')
    const constraints = []
    if (filters.userId !== undefined) {
      if (!validId(filters.userId)) throw new DataServiceError('invalid-filter')
      constraints.push(where('userId', '==', filters.userId))
    }
    if (filters.status !== undefined) {
      if (!Object.values(ORDER_STATUSES).includes(filters.status))
        throw new DataServiceError('invalid-filter')
      constraints.push(where('status', '==', filters.status))
    }
    return readMany(
      query(orders(), ...constraints, orderBy('createdAt', 'desc'), limit(ORDER_LIST_LIMIT)),
      readOrder,
    )
  })
