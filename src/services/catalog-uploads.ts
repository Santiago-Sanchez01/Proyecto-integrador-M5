import { adminRequest, AdminApiError } from './admin-api'
import {
  CATALOG_MEDIA_ROUTE,
  IMAGE_LIMIT,
  matchesImageHeader,
  publishedImage,
  uploadId,
  validMime,
} from '../utils/catalog-image'

export async function validateImage(file: File) {
  if (
    !validMime(file.type) ||
    file.size < 1 ||
    file.size > IMAGE_LIMIT ||
    !matchesImageHeader(new Uint8Array(await file.slice(0, 16).arrayBuffer()), file.type)
  )
    throw new AdminApiError('invalid-image')
}
function putFile(url: string, file: File, progress: (n: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest()
    request.open('PUT', url)
    request.setRequestHeader('Content-Type', file.type)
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
    request.send(file)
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
  if (!uploadId(session.id) || typeof session.url !== 'string')
    throw new AdminApiError('invalid-upload')
  const target = new URL(session.url, location.origin)
  const mock =
    import.meta.env.DEV &&
    target.origin === location.origin &&
    target.pathname.startsWith('/api/admin/mock-media/')
  if (
    !mock &&
    (target.protocol !== 'https:' ||
      !/^[a-f0-9]{32}\.r2\.cloudflarestorage\.com$/.test(target.host) ||
      !target.pathname.endsWith('/staging/' + session.id))
  )
    throw new AdminApiError('invalid-upload')
  await putFile(target.href, file, progress)
  return session.id
}

export async function finishCatalogImage(id: string) {
  const result = await adminRequest('uploads/finalize', { id })
  if (typeof result.storageKey !== 'string' || !result.storageKey.startsWith('published/'))
    throw new AdminApiError('invalid-upload')
  const name = result.storageKey.slice('published/'.length)
  const url = CATALOG_MEDIA_ROUTE + '/' + name
  if (publishedImage(name)?.id !== id || result.url !== url)
    throw new AdminApiError('invalid-upload')
  return { url, storageKey: result.storageKey }
}
