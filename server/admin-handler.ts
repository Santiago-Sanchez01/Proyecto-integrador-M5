import type { DecodedIdToken } from 'firebase-admin/auth'
import { OrderError } from './order-errors.js'
import { checkoutAdmin } from './firebase-admin.js'
import { readBody } from './order-handler.js'

type AdminServices = ReturnType<typeof checkoutAdmin>
type JsonAction = (
  body: unknown,
  actor: DecodedIdToken,
  services: AdminServices,
) => Promise<unknown>

export function adminHandler(
  method: 'PATCH' | 'POST',
  action: JsonAction,
  services: () => AdminServices = checkoutAdmin,
) {
  return authenticatedJsonHandler(method, action, services, { admin: true })
}

export function authenticatedJsonHandler(
  method: 'PATCH' | 'POST',
  action: JsonAction,
  services: () => AdminServices,
  options: { admin: boolean; limit?: number },
) {
  return async (request: Request) => {
    const headers = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }
    const fail = (code: string, status: number, extra?: Record<string, string>) =>
      Response.json({ code }, { status, headers: { ...headers, ...extra } })
    if (request.method !== method) return fail('method-not-allowed', 405, { allow: method })
    const authorization = request.headers.get('authorization') ?? ''
    const token =
      authorization.length <= 8192 && /^Bearer ([\w-]+\.[\w-]+\.[\w-]*)$/i.exec(authorization)?.[1]
    if (!token) return fail('unauthenticated', 401)
    try {
      const runtime = services()
      let actor: DecodedIdToken
      try {
        actor = await runtime.auth.verifyIdToken(token, true)
      } catch {
        return fail('unauthenticated', 401)
      }
      if (options.admin && actor.admin !== true) return fail('permission-denied', 403)
      if (
        request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !==
        'application/json'
      )
        return fail('unsupported-media-type', 415)
      let body: unknown
      try {
        body = await readBody(request, options.limit)
      } catch (error) {
        if (error instanceof OrderError) throw error
        return fail('invalid-request', 400)
      }
      return Response.json(await action(body, actor, runtime), { headers })
    } catch (error) {
      return error instanceof OrderError
        ? fail(error.code, error.status)
        : fail(options.admin ? 'admin-unavailable' : 'cart-unavailable', 503)
    }
  }
}
