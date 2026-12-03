import type { DecodedIdToken } from 'firebase-admin/auth'
import { parseCheckoutRequest } from '../src/utils/checkout-validation.js'
import type { CheckoutRequest, CheckoutReceipt } from '../src/utils/checkout-validation.js'
import { OrderError } from './order-errors.js'

export const MAX_ORDER_BODY_BYTES = 16384
const headers = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }
const failure = (status: number, code: string, details?: unknown, extra?: Record<string, string>) =>
  Response.json(
    { code, ...(details ? { details } : {}) },
    { status, headers: { ...headers, ...extra } },
  )

export async function readBody(request: Request): Promise<unknown> {
  if (!request.body || Number(request.headers.get('content-length')) > MAX_ORDER_BODY_BYTES) {
    throw new OrderError(413, 'body-too-large')
  }
  const reader = request.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let bytes = 0
  let text = ''
  try {
    while (true) {
      const result = await reader.read()
      if (result.done) break
      bytes += result.value.byteLength
      if (bytes > MAX_ORDER_BODY_BYTES) {
        void reader.cancel().catch(() => undefined)
        throw new OrderError(413, 'body-too-large')
      }
      text += decoder.decode(result.value, { stream: true })
    }
    return JSON.parse(text + decoder.decode())
  } finally {
    reader.releaseLock()
  }
}

export interface OrderHandlerDependencies {
  verifyToken: (token: string) => Promise<DecodedIdToken>
  create: (actor: DecodedIdToken, input: CheckoutRequest) => Promise<CheckoutReceipt>
}

export function orderHandler(dependencies: () => OrderHandlerDependencies) {
  return async (request: Request): Promise<Response> => {
    if (request.method !== 'POST')
      return failure(405, 'method-not-allowed', undefined, { allow: 'POST' })
    const authorization = request.headers.get('authorization') ?? ''
    const token =
      authorization.length <= 8192 &&
      /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*)$/i.exec(authorization)
    if (!token) return failure(401, 'unauthenticated')
    if (
      request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json'
    )
      return failure(415, 'unsupported-media-type')
    let input: CheckoutRequest | null
    try {
      input = parseCheckoutRequest(await readBody(request))
    } catch (error) {
      return error instanceof OrderError
        ? failure(error.status, error.code)
        : failure(400, 'invalid-request')
    }
    if (!input) return failure(400, 'invalid-request')
    let services: OrderHandlerDependencies
    try {
      services = dependencies()
    } catch {
      return failure(503, 'checkout-unavailable')
    }
    let actor: DecodedIdToken
    try {
      actor = await services.verifyToken(token[1])
    } catch {
      return failure(401, 'unauthenticated')
    }
    try {
      return Response.json(await services.create(actor, input), { headers })
    } catch (error) {
      if (error instanceof OrderError) return failure(error.status, error.code, error.details)
      return failure(503, 'checkout-unavailable')
    }
  }
}
