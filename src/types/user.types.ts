import type { USER_ROLES } from '../constants/roles.js'
import type { EntityId } from './common.types.js'

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES]

export interface UserProfile {
  uid: EntityId
  email: string
  displayName: string
  photoURL: string | null
  role: UserRole
  createdAt: Date
  updatedAt: Date
}

export interface UpdateUserProfileInput {
  displayName?: string
  photoURL?: string | null
}
