import { requireUser } from '../data/firestore'
import { record } from '../utils/checkout-validation'
export class AdminApiError extends Error {}
export async function adminRequest(
  endpoint: string,
  data: unknown,
  method: 'POST' | 'PATCH' = 'POST',
) {
  const token = await requireUser().getIdToken()
  const result = await fetch('/api/admin/' + endpoint, {
    method,
    headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(25000),
  })
  const body: unknown = await result.json().catch(() => null)
  if (!record(body) || !result.ok)
    throw new AdminApiError(
      record(body) && typeof body.code === 'string' ? body.code : 'admin-unavailable',
    )
  return body
}
