import { Timestamp } from 'firebase/firestore'
import {
  CART_DOCUMENT_VERSION,
  LEGACY_CART_LINES,
  MAX_CART_LINES,
  MAX_CART_QUANTITY,
} from '../constants/cart.js'
import {
  COMIC_SUBCATEGORIES,
  COLLECTIBLE_SUBCATEGORIES,
  MERCHANDISING_SUBCATEGORIES,
  PRODUCT_CATEGORIES,
} from '../constants/categories.js'
import { ARGENTINA_PROVINCES, PAYMENT_METHODS, SHIPPING_METHODS } from '../constants/checkout.js'
import { ORDER_STATUSES } from '../constants/orders.js'
import { USER_ROLES } from '../constants/roles.js'
import type { Cart, CartItem, Order, Product, ProductImage, UserProfile } from '../types/index.js'
import { normalizeSearchText } from '../utils/search.utils.js'
import { canTransitionOrderStatus } from '../utils/order.utils.js'
import { isNonEmptyString, isValidMoneyAmount } from '../utils/validation.utils.js'

type StoredEntity<T> = T extends { id: string; createdAt: Date; updatedAt: Date }
  ? Omit<T, 'id' | 'createdAt' | 'updatedAt'> & { createdAt: Timestamp; updatedAt: Timestamp }
  : never

export type ProductDocument = StoredEntity<Product>
type ProductFields = Omit<StoredEntity<Product>, 'createdAt' | 'updatedAt'>
export type UserDocument = Omit<UserProfile, 'uid' | 'createdAt' | 'updatedAt'> & {
  createdAt: Timestamp
  updatedAt: Timestamp
}
export type CartDocument = Omit<Cart, 'updatedAt'> & { updatedAt: Timestamp }
export type OrderDocument = Omit<StoredEntity<Order>, 'statusHistory'> & {
  statusHistory: (Omit<Order['statusHistory'][number], 'changedAt'> & { changedAt: Timestamp })[]
}

export class InvalidDocumentError extends Error {
  readonly entity: string

  constructor(entity: string) {
    super(`Invalid ${entity} document`)
    this.name = 'InvalidDocumentError'
    this.entity = entity
  }
}

type RecordValue = Record<string, unknown>
const record = (value: unknown): value is RecordValue =>
  typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype

export const text = (value: unknown, max = 200): value is string =>
  isNonEmptyString(value) && value.length <= max

export const validId = (value: unknown): value is string =>
  text(value, 256) &&
  !value.includes('/') &&
  value !== '.' &&
  value !== '..' &&
  !/^__.*__$/.test(value)

const boundedInt = (value: unknown, max: number, min = 0): value is number =>
  isValidMoneyAmount(value) && value >= min && value <= max

const list = <T>(value: unknown, item: (entry: unknown) => entry is T, max: number): value is T[] =>
  Array.isArray(value) && value.length <= max && Array.from(value).every(item)

const oneOf = <T extends string>(values: readonly T[], value: unknown): value is T =>
  values.some((entry) => entry === value)

const optional = (value: unknown, validate: (value: unknown) => boolean) =>
  value === undefined || validate(value)

const timestamp = (value: unknown): value is Timestamp => value instanceof Timestamp
const dates = (
  value: RecordValue,
): value is RecordValue & { createdAt: Timestamp; updatedAt: Timestamp } =>
  timestamp(value.createdAt) &&
  timestamp(value.updatedAt) &&
  value.createdAt.toMillis() <= value.updatedAt.toMillis()
const category = (value: unknown) => oneOf(Object.values(PRODUCT_CATEGORIES), value)
const status = (value: unknown) => oneOf(Object.values(ORDER_STATUSES), value)
const shortText = (value: unknown): value is string => text(value)

function image(value: unknown): value is ProductImage {
  return (
    record(value) &&
    text(value.url, 2048) &&
    (/^https:\/\//.test(value.url) || /^\/(?![\\/])/.test(value.url)) &&
    text(value.alt) &&
    optional(value.storageKey, (key) => text(key, 512))
  )
}

function specifications(value: RecordValue) {
  const spec = value.specifications
  if (!record(spec)) return false
  switch (value.category) {
    case 'comics':
      return (
        oneOf(COMIC_SUBCATEGORIES, value.subcategory) &&
        text(spec.publisher) &&
        list(spec.authors, shortText, 20) &&
        list(spec.artists, shortText, 20) &&
        text(spec.language) &&
        optional(spec.pageCount, (count) => boundedInt(count, 10000, 1)) &&
        optional(spec.isbn, (isbn) => text(isbn, 32)) &&
        optional(spec.publicationYear, (year) => boundedInt(year, 2200, 1800))
      )
    case 'collectibles':
      return (
        oneOf(COLLECTIBLE_SUBCATEGORIES, value.subcategory) &&
        text(spec.manufacturer) &&
        optional(spec.material, shortText) &&
        optional(spec.scale, shortText) &&
        optional(
          spec.heightCm,
          (height) => typeof height === 'number' && height > 0 && height <= 1000,
        ) &&
        optional(spec.limitedEdition, (limited) => typeof limited === 'boolean') &&
        optional(spec.editionSize, (size) => boundedInt(size, 1000000, 1))
      )
    case 'merchandising':
      return (
        oneOf(MERCHANDISING_SUBCATEGORIES, value.subcategory) &&
        optional(spec.material, shortText) &&
        optional(spec.size, shortText) &&
        optional(spec.color, shortText)
      )
    default:
      return false
  }
}

function isProductFields(value: unknown): value is ProductFields {
  return (
    record(value) &&
    text(value.name) &&
    text(value.nameNormalized, 400) &&
    value.nameNormalized === normalizeSearchText(value.name) &&
    text(value.description, 5000) &&
    boundedInt(value.priceInCents, 1000000000) &&
    value.currency === 'ARS' &&
    boundedInt(value.stock, 1000000) &&
    list(value.images, image, 4) &&
    text(value.franchise) &&
    text(value.brand) &&
    list(value.characterIds, validId, 20) &&
    list(value.collectionIds, validId, 20) &&
    typeof value.featured === 'boolean' &&
    typeof value.active === 'boolean' &&
    specifications(value)
  )
}

function isProductDocument(value: unknown): value is ProductDocument {
  return record(value) && dates(value) && isProductFields(value)
}

export function readProductFields(value: unknown): ProductFields {
  if (!isProductFields(value)) throw new InvalidDocumentError('product')
  return value
}

export const email = (value: unknown): value is string =>
  text(value, 320) && /^[^\s@]+@[^\s@]+$/.test(value)
export const photo = (value: unknown): value is string | null =>
  value === null || (text(value, 2048) && /^https:\/\//.test(value))

function isUserDocument(value: unknown): value is UserDocument {
  return (
    record(value) &&
    dates(value) &&
    email(value.email) &&
    text(value.displayName) &&
    photo(value.photoURL) &&
    oneOf(Object.values(USER_ROLES), value.role)
  )
}

function itemSnapshot(value: RecordValue) {
  return (
    validId(value.productId) &&
    text(value.name) &&
    category(value.category) &&
    (value.image === null || image(value.image)) &&
    value.currency === 'ARS' &&
    boundedInt(value.unitPriceInCents, 1000000000) &&
    boundedInt(value.quantity, MAX_CART_QUANTITY, 1)
  )
}

function cartItem(value: unknown): value is CartItem {
  return record(value) && itemSnapshot(value) && boundedInt(value.stock, 1000000)
}

export function validateCartItems(value: unknown): value is CartItem[] {
  return (
    list(value, cartItem, MAX_CART_LINES) &&
    new Set(value.map((item) => item.productId)).size === value.length
  )
}

function isOrderItem(value: unknown): value is OrderDocument['items'][number] {
  return (
    record(value) &&
    itemSnapshot(value) &&
    typeof value.quantity === 'number' &&
    typeof value.unitPriceInCents === 'number' &&
    value.subtotalInCents === value.quantity * value.unitPriceInCents
  )
}

function historyEntry(value: unknown): value is OrderDocument['statusHistory'][number] {
  return (
    record(value) &&
    status(value.status) &&
    timestamp(value.changedAt) &&
    validId(value.changedBy) &&
    optional(value.previousStatus, status)
  )
}

function shipping(value: unknown) {
  if (
    !record(value) ||
    !oneOf(Object.values(SHIPPING_METHODS), value.method) ||
    !record(value.address)
  )
    return false
  const address = value.address
  return (
    text(address.recipientName) &&
    text(address.phone) &&
    text(address.street) &&
    text(address.streetNumber) &&
    text(address.city) &&
    text(address.postalCode) &&
    oneOf(ARGENTINA_PROVINCES, address.province) &&
    address.country === 'AR' &&
    optional(address.apartment, shortText) &&
    optional(address.additionalInfo, (info) => text(info, 500))
  )
}

function isOrderDocument(value: unknown): value is OrderDocument {
  if (
    !record(value) ||
    !dates(value) ||
    !validId(value.checkoutId) ||
    !validId(value.userId) ||
    !record(value.customer) ||
    value.customer.userId !== value.userId ||
    !email(value.customer.email) ||
    !text(value.customer.displayName) ||
    !shipping(value.shipping) ||
    !record(value.payment) ||
    value.payment.simulated !== true ||
    !oneOf(Object.values(PAYMENT_METHODS), value.payment.method) ||
    !list(value.items, isOrderItem, 20) ||
    !value.items.length ||
    new Set(value.items.map((item) => item.productId)).size !== value.items.length ||
    !status(value.status) ||
    !list(value.statusHistory, historyEntry, 3) ||
    value.statusHistory[0]?.status !== 'pending' ||
    value.statusHistory[value.statusHistory.length - 1]?.status !== value.status ||
    value.currency !== 'ARS' ||
    !isValidMoneyAmount(value.shippingInCents) ||
    !isValidMoneyAmount(value.totalInCents)
  )
    return false
  const subtotal = value.items.reduce((sum, item) => sum + item.subtotalInCents, 0)
  return (
    value.subtotalInCents === subtotal &&
    value.totalInCents === subtotal + value.shippingInCents &&
    value.statusHistory.every((entry, index, history) => {
      const previous = history[index - 1]
      return (
        entry.changedAt.toMillis() >= value.createdAt.toMillis() &&
        entry.changedAt.toMillis() <= value.updatedAt.toMillis() &&
        (entry.previousStatus === undefined || entry.previousStatus === previous?.status) &&
        (!previous ||
          (previous.changedAt.toMillis() <= entry.changedAt.toMillis() &&
            canTransitionOrderStatus(previous.status, entry.status)))
      )
    })
  )
}

function domainDates(value: { createdAt: Timestamp; updatedAt: Timestamp }) {
  return { createdAt: value.createdAt.toDate(), updatedAt: value.updatedAt.toDate() }
}

export function readProduct(id: string, value: unknown): Product {
  if (!validId(id) || !isProductDocument(value)) throw new InvalidDocumentError('product')
  return { ...value, ...domainDates(value), id }
}

export function readUser(uid: string, value: unknown): UserProfile {
  if (!validId(uid) || !isUserDocument(value)) throw new InvalidDocumentError('user')
  return { ...value, ...domainDates(value), uid }
}

export function readCartFields(uid: string, value: unknown) {
  if (
    !validId(uid) ||
    !record(value) ||
    value.userId !== uid ||
    !validateCartItems(value.items) ||
    (value.version === undefined
      ? value.items.length > LEGACY_CART_LINES
      : value.version !== CART_DOCUMENT_VERSION)
  )
    throw new InvalidDocumentError('cart')
  return { userId: uid, items: value.items, updatedAt: value.updatedAt }
}

export function readCart(uid: string, value: unknown): Cart {
  const fields = readCartFields(uid, value)
  if (!timestamp(fields.updatedAt)) throw new InvalidDocumentError('cart')
  return { ...fields, updatedAt: fields.updatedAt.toDate() }
}

export function readOrder(id: string, value: unknown): Order {
  if (!validId(id) || !isOrderDocument(value)) throw new InvalidDocumentError('order')
  return {
    ...value,
    ...domainDates(value),
    id,
    statusHistory: value.statusHistory.map((entry) => ({
      ...entry,
      changedAt: entry.changedAt.toDate(),
    })),
  }
}

export function productDocument(product: Product): ProductDocument {
  const { id, createdAt, updatedAt, ...fields } = product
  const value = cleanDocument({
    ...fields,
    nameNormalized: normalizeSearchText(fields.name),
    createdAt: Timestamp.fromDate(createdAt),
    updatedAt: Timestamp.fromDate(updatedAt),
  })
  if (!validId(id) || !isProductDocument(value)) throw new InvalidDocumentError('product')
  return value
}

export function cleanDocument(value: unknown): unknown {
  if (Array.isArray(value)) return Array.from(value, cleanDocument)
  if (!record(value)) return value
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, entry]) => entry !== undefined)
      .map(([key, entry]) => [key, cleanDocument(entry)]),
  )
}
