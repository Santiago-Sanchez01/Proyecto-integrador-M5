export type EntityId = string

export type Currency = 'ARS'

export interface BaseEntity {
  id: EntityId
  createdAt: Date
  updatedAt: Date
}

export interface ProductImage {
  url: string
  alt: string
  storageKey?: string
}
