import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import AdminImageEditor from '../../pages/admin/AdminImageEditor'
import { finishCatalogImage, stageCatalogImage } from '../../services/catalog-uploads'
import type { ProductImage } from '../../types'

vi.mock('../../services/catalog-uploads', () => ({
  validateImage: vi.fn(),
  stageCatalogImage: vi.fn(),
  finishCatalogImage: vi.fn(),
}))
vi.mock('../../services/admin-api', () => ({ AdminApiError: Error }))

function Editor({ uploadsEnabled = true }: { uploadsEnabled?: boolean }) {
  const [images, setImages] = useState<ProductImage[]>([])
  const [busy, setBusy] = useState(false)
  return (
    <AdminImageEditor
      uploadsEnabled={uploadsEnabled}
      productId="sku-test"
      images={images}
      change={setImages}
      busy={busy}
      onBusy={setBusy}
    />
  )
}
afterEach(() => vi.unstubAllGlobals())

it('does not offer an upload while storage is disabled', () => {
  render(<Editor uploadsEnabled={false} />)
  expect(screen.getByText('La subida de imágenes está deshabilitada.')).toBeInTheDocument()
  expect(screen.queryByLabelText('Seleccionar imagen o arrastrarla aquí')).not.toBeInTheDocument()
})
it('retries finalization of the same product-bound upload after an interrupted response', async () => {
  const create = vi.fn(() => 'blob:catalog-preview')
  const release = vi.fn()
  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL = create
      static revokeObjectURL = release
    },
  )
  vi.mocked(stageCatalogImage).mockResolvedValue('an-intent')
  vi.mocked(finishCatalogImage).mockRejectedValueOnce(new Error('timeout')).mockResolvedValueOnce({
    url: 'https://example.test/catalog/managed/an-intent',
    storageKey: 'catalog/managed/an-intent',
  })
  const user = userEvent.setup()
  render(<Editor />)
  const file = new File(['image'], 'preview.png', { type: 'image/png' })
  await user.upload(screen.getByLabelText('Seleccionar imagen o arrastrarla aquí'), file)
  await user.type(await screen.findByLabelText('Texto alternativo de la nueva imagen'), 'Portada')
  await user.click(screen.getByRole('button', { name: 'Subir imagen' }))
  expect(await screen.findByText(/Podés reintentar con el mismo archivo/)).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Subir imagen' }))
  expect(await screen.findByText(/Imagen verificada/)).toBeInTheDocument()
  expect(stageCatalogImage).toHaveBeenCalledExactlyOnceWith(file, 'sku-test', expect.any(Function))
  expect(vi.mocked(finishCatalogImage).mock.calls).toEqual([['an-intent'], ['an-intent']])
  expect(screen.getByRole('img', { name: 'Portada' })).toBeInTheDocument()
  expect(release).toHaveBeenCalledWith('blob:catalog-preview')
})
