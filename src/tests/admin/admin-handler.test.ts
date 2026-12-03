// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import type { DecodedIdToken } from 'firebase-admin/auth'
import { adminHandler } from '../../../server/admin-handler'
import { checkoutAdmin } from '../../../server/firebase-admin'
import { OrderError } from '../../../server/order-errors'
vi.mock('../../../server/firebase-admin', () => ({ checkoutAdmin: vi.fn() }))
const verify = vi.fn()
vi.mocked(checkoutAdmin).mockImplementation(
  () =>
    ({ auth: { verifyIdToken: verify }, db: {} }) as unknown as ReturnType<typeof checkoutAdmin>,
)
function request(token?: string, body: unknown = { status: 'cancelled' }) {
  return new Request('http://localhost/api/admin/order-status', {
    method: 'PATCH',
    headers: {
      ...(token ? { authorization: 'Bearer ' + token } : {}),
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  })
}
describe('admin API authorization', () => {
  it('denies absent, invalid and non-boolean admin claims and asks Firebase to check revocation', async () => {
    const action = vi.fn()
    const handle = adminHandler('PATCH', action)
    expect((await handle(request())).status).toBe(401)
    verify.mockRejectedValueOnce(new Error('revoked-token'))
    expect((await handle(request('a.b.c'))).status).toBe(401)
    verify.mockResolvedValueOnce({ uid: 'customer', admin: 'true' })
    expect((await handle(request('a.b.c'))).status).toBe(403)
    expect(verify).toHaveBeenCalledWith('a.b.c', true)
    expect(action).not.toHaveBeenCalled()
  })
  it('uses only the verified operator and masks all unrelated errors', async () => {
    const actor: DecodedIdToken = {
      uid: 'operator',
      sub: 'operator',
      admin: true,
      aud: 'demo-comic-vault',
      iss: 'local',
      iat: 1,
      exp: 2,
      auth_time: 1,
      firebase: { sign_in_provider: 'password', identities: {} },
    }
    verify.mockResolvedValue(actor)
    const action = vi
      .fn()
      .mockResolvedValueOnce({ status: 'cancelled' })
      .mockRejectedValueOnce(new OrderError(409, 'invalid-transition'))
      .mockRejectedValueOnce(new Error('private'))
    const handle = adminHandler('PATCH', action)
    expect((await handle(request('a.b.c'))).status).toBe(200)
    expect(action.mock.calls[0][1]).toBe(actor)
    expect((await handle(request('a.b.c'))).status).toBe(409)
    const last = await handle(request('a.b.c'))
    expect(last.headers.get('cache-control')).toBe('no-store')
    expect(await last.json()).toEqual({ code: 'admin-unavailable' })
    expect((await handle(new Request('http://localhost/api/admin/order-status'))).status).toBe(405)
  })
})
