import { adminRequest, AdminApiError } from './admin-api'
import { IMAGE_LIMIT, matchesImageHeader, validMime } from '../utils/catalog-image'
import { record } from '../utils/checkout-validation'

export async function validateImage(file: File) {
  if (
    !validMime(file.type) ||
    file.size < 1 ||
    file.size > IMAGE_LIMIT ||
    !matchesImageHeader(new Uint8Array(await file.slice(0, 16).arrayBuffer()), file.type)
  )
    throw new AdminApiError('invalid-image')
}
function postFile(
  url: string,
  fields: Record<string, unknown>,
  file: File,
  progress: (n: number) => void,
) {
  const body = new FormData()
  for (const [name, value] of Object.entries(fields)) {
    if (typeof value !== 'string') throw new AdminApiError('invalid-upload')
    body.append(name, value)
  }
  body.append('file', file)
  return new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest()
    request.open('POST', url)
    request.timeout = 60000
    request.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) progress(Math.round((event.loaded / event.total) * 100))
    })
    const failed = () => reject(new AdminApiError('upload-failed'))
    request.addEventListener('load', () =>
      request.status >= 200 && request.status < 300 ? resolve() : failed(),
    )
    request.addEventListener('error', failed)
    request.addEventListener('timeout', failed)
    request.send(body)
  })
}
export async function stageCatalogImage(
  file: File,
  productId: string,
  progress: (n: number) => void,
) {
  await validateImage(file)
  const bytes = await file.arrayBuffer()
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  const session = await adminRequest('uploads/presign', {
    productId,
    mime: file.type,
    size: file.size,
    checksum: btoa(String.fromCharCode(...hash)),
  })
  if (typeof session.id !== 'string' || typeof session.url !== 'string' || !record(session.fields))
    throw new AdminApiError('invalid-upload')
  const target = new URL(session.url, location.origin)
  const mock =
    import.meta.env.DEV &&
    target.origin === location.origin &&
    target.pathname.startsWith('/api/admin/mock-media/')
  if (!mock && (target.protocol !== 'https:' || !target.hostname.endsWith('.amazonaws.com')))
    throw new AdminApiError('invalid-upload')
  await postFile(target.href, session.fields, file, progress)
  return session.id
}

export async function finishCatalogImage(id: string) {
  const result = await adminRequest('uploads/finalize', { id })
  if (typeof result.url !== 'string' || result.storageKey !== 'catalog/managed/' + id)
    throw new AdminApiError('invalid-upload')
  return { url: result.url, storageKey: result.storageKey }
}
