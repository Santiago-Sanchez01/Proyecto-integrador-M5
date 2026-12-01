export const USER_ROLES = {
  CUSTOMER: 'customer',
  ADMIN: 'admin',
} as const

export const DEFAULT_USER_ROLE = USER_ROLES.CUSTOMER

export const ROLE_LABELS = {
  [USER_ROLES.CUSTOMER]: 'Cliente',
  [USER_ROLES.ADMIN]: 'Administrador',
} as const
