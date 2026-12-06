// @vitest-environment node
import { webcrypto } from 'node:crypto'
import { afterEach, expect, it, vi } from 'vitest'
import { finishCatalogImage, stageCatalogImage } from '../../services/catalog-uploads'
import { adminRequest } from '../../services/admin-api'

vi.mock('../../services/admin-api', () => ({
  AdminApiError: Error,
  adminRequest: vi.fn(),
}))

const fixtures = vi.hoisted(() => ({ open: vi.fn(), headers: vi.fn(), send: vi.fn() }))
class DirectRequest {
  open = fixtures.open
  setRequestHeader = fixtures.headers
  timeout = 0
  status = 200
  upload = new EventTarget()
  events = new EventTarget()
  addEventListener(name: string, listener: () => void) {
    this.events.addEventListener(name, listener)
  }
  send(body: File) {
    fixtures.send(body)
    this.events.dispatchEvent(new Event('load'))
  }
}

const id = '01234567-89ab-4def-8abc-0123456789ab'
const file = new File([Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10)], 'fixture.png', {
  type: 'image/png',
})
afterEach(() => vi.unstubAllGlobals())

it('sends the raw image through a signed R2 PUT', async () => {
  const url =
    'https://' + 'a'.repeat(32) + '.r2.cloudflarestorage.com/test/staging/' + id + '?signed=fixture'
  vi.stubGlobal('location', new URL('https://store.example.test'))
  vi.stubGlobal('XMLHttpRequest', DirectRequest)
  vi.stubGlobal('crypto', webcrypto)
  vi.mocked(adminRequest).mockResolvedValue({ id, url })
  await expect(stageCatalogImage(file, 'product', vi.fn())).resolves.toBe(id)
  expect(fixtures.open).toHaveBeenCalledWith('PUT', url)
  expect(fixtures.headers).toHaveBeenCalledWith('Content-Type', 'image/png')
  expect(fixtures.send).toHaveBeenCalledWith(file)
  vi.mocked(adminRequest).mockResolvedValueOnce({ id, url: 'https://example.test/staging/' + id })
  await expect(stageCatalogImage(file, 'product', vi.fn())).rejects.toThrow('invalid-upload')
  expect(fixtures.send).toHaveBeenCalledTimes(1)
})

it('accepts only the canonical publication reference for the current intent', async () => {
  const name = id + '-' + 'a'.repeat(64) + '.webp'
  const expected = { storageKey: 'published/' + name, url: '/api/catalog-media/' + name }
  vi.mocked(adminRequest).mockResolvedValueOnce(expected)
  await expect(finishCatalogImage(id)).resolves.toEqual(expected)
  vi.mocked(adminRequest).mockResolvedValueOnce({
    ...expected,
    url: 'https://example.test/' + name,
  })
  await expect(finishCatalogImage(id)).rejects.toThrow('invalid-upload')
})
