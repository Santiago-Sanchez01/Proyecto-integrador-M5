// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import type { DecodedIdToken } from 'firebase-admin/auth'
import { adminHandler } from '../../../server/admin-handler'
import { checkoutAdmin } from '../../../server/firebase-admin'
import { OrderError } from '../../../server/order-errors'
import { r2Catalog } from '../../../server/r2-catalog'
import presign from '../../../api/admin/uploads/presign'
import finalize from '../../../api/admin/uploads/finalize'

vi.mock('../../../server/firebase-admin', () => ({ checkoutAdmin: vi.fn() }))
vi.mock('../../../server/r2-catalog', () => ({ r2Catalog: vi.fn() }))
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

it.each([
  ['presign', presign.fetch],
  ['finalize', finalize.fetch],
] as const)('blocks the %s route on the server without touching storage', async (route, handle) => {
  const send = () =>
    handle(
      new Request('http://localhost/api/admin/uploads/' + route, {
        method: 'POST',
        headers: { authorization: 'Bearer a.b.c', 'content-type': 'application/json' },
        body: '{}',
      }),
    )
  vi.stubEnv('VERCEL_ENV', 'production')
  vi.stubEnv('FIREBASE_CHECKOUT_USE_EMULATORS', undefined)
  vi.stubEnv('VITE_CATALOG_UPLOADS_ENABLED', 'false')
  vi.stubEnv('CATALOG_UPLOAD_SMOKE_TARGET', undefined)
  verify.mockResolvedValue({ uid: 'operator', admin: true })
  try {
    const disabled = await send()
    expect(disabled.status).toBe(503)
    expect(await disabled.json()).toEqual({ code: 'uploads-unavailable' })
    vi.stubEnv('VITE_CATALOG_UPLOADS_ENABLED', 'true')
    vi.stubEnv('CATALOG_UPLOAD_SMOKE_TARGET', 'other-operator:seed-comic-mafalda')
    expect((await send()).status).toBe(503)
    expect(r2Catalog).not.toHaveBeenCalled()
  } finally {
    vi.unstubAllEnvs()
  }
})
