// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import type { DecodedIdToken } from 'firebase-admin/auth'
import { orderHandler, MAX_ORDER_BODY_BYTES } from '../../../server/order-handler'
import { checkoutFixture } from '../fixtures/checkout.fixture'
import { checkoutShipping } from '../../utils/checkout.utils'

const actor: DecodedIdToken = {
  uid: 'local',
  sub: 'local',
  aud: 'demo-comic-vault',
  iss: 'local',
  iat: 1,
  exp: 2,
  auth_time: 1,
  firebase: { sign_in_provider: 'password', identities: {} },
}
const request = (
  payload: unknown,
  headers: Record<string, string> = {
    authorization: 'Bearer a.b.c',
    'content-type': 'application/json',
  },
) =>
  new Request('http://localhost/api/orders', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  })
const getHandler = () => {
  const verifyToken = vi.fn(async () => actor)
  const create = vi.fn(async () => ({ orderId: 'order', cartCleaned: false }))
  return { verifyToken, create, handle: orderHandler(() => ({ verifyToken, create })) }
}

describe('order endpoint boundary', () => {
  it('restricts method, media type and absent tokens', async () => {
    const { handle, verifyToken } = getHandler()
    expect((await handle(new Request('http://localhost/api/orders'))).status).toBe(405)
    expect((await handle(request(checkoutFixture(), {}))).status).toBe(401)
    expect(
      (
        await handle(
          request(checkoutFixture(), {
            authorization: 'Bearer a.b.c',
            'content-type': 'text/plain',
          }),
        )
      ).status,
    ).toBe(415)
    expect(verifyToken).not.toHaveBeenCalled()
  })
  it('discards auth internals', async () => {
    const { handle, verifyToken, create } = getHandler()
    verifyToken.mockRejectedValue(new Error('private detail'))
    const response = await handle(request(checkoutFixture()))
    expect(response.status).toBe(401)
    expect(await response.json()).toEqual({ code: 'unauthenticated' })
    expect(create).not.toHaveBeenCalled()
  })
  it('rejects UID, quantities, duplicate products, oversize and real payment fields', async () => {
    const { handle, create } = getHandler()
    const input = checkoutFixture()
    for (const candidate of [
      { ...input, userId: 'other' },
      { ...input, items: [{ ...input.items[0], quantity: 1.5 }] },
      { ...input, items: [input.items[0], input.items[0]] },
      { ...input, payment: { ...input.payment, card: 'never accepted' } },
      { ...input, payment: { ...input.payment, simulated: false } },
      {
        ...input,
        shipping: { ...input.shipping, address: { ...input.shipping.address, phone: 'invalid' } },
      },
    ])
      expect((await handle(request(candidate))).status).toBe(400)
    expect((await handle(request('x'.repeat(MAX_ORDER_BODY_BYTES)))).status).toBe(413)
    expect(create).not.toHaveBeenCalled()
  })
  it('passes verified identity and masks internal errors without caching PII', async () => {
    const { handle, create } = getHandler()
    const input = checkoutFixture()
    expect((await handle(request(input))).status).toBe(200)
    expect(create).toHaveBeenCalledWith(actor, input)
    create.mockRejectedValue(new Error('database secret'))
    const result = await handle(request(input))
    expect(result.status).toBe(503)
    expect(result.headers.get('cache-control')).toBe('no-store')
    expect(await result.json()).toEqual({ code: 'checkout-unavailable' })
  })
  it('applies the free shipping threshold only to standard shipping', () => {
    expect(checkoutShipping(14_999_999, 'standard')).toBe(599_000)
    expect(checkoutShipping(15_000_000, 'standard')).toBe(0)
    expect(checkoutShipping(15_000_000, 'express')).toBe(999_000)
  })
})
