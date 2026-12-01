import { describe, expect, it } from 'vitest'

import { USER_ROLES, DEFAULT_USER_ROLE, ROLE_LABELS } from '../../constants/roles'

describe('Role constants', () => {
  it('defines the supported user roles', () => {
    expect(USER_ROLES).toEqual({
      CUSTOMER: 'customer',
      ADMIN: 'admin',
    })
  })

  it('defines customer as the default user role', () => {
    expect(DEFAULT_USER_ROLE).toBe('customer')
  })

  it('does not grant administrative privileges by default', () => {
    expect(DEFAULT_USER_ROLE).not.toBe(USER_ROLES.ADMIN)
  })

  it('defines Spanish labels for user roles', () => {
    expect(ROLE_LABELS).toEqual({
      customer: 'Cliente',
      admin: 'Administrador',
    })
  })

  it('provides a label for every supported user role', () => {
    expect(Object.keys(ROLE_LABELS).sort()).toEqual(Object.values(USER_ROLES).sort())
  })
})
