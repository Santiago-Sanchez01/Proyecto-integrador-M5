import { useEffect, useRef, useState } from 'react'
import { Button, Input } from '../../components/ui/Controls'
import type { ProductImage } from '../../types'
import {
  finishCatalogImage,
  stageCatalogImage,
  validateImage,
} from '../../services/catalog-uploads'
import { AdminApiError } from '../../services/admin-api'

export default function AdminImageEditor({
  images,
  productId,
  uploadsEnabled,
  change,
  busy,
  onBusy,
}: {
  images: ProductImage[]
  productId: string
  uploadsEnabled: boolean
  change: (value: ProductImage[]) => void
  busy: boolean
  onBusy: (busy: boolean) => void
}) {
  const [file, setFile] = useState<File>()
  const [preview, setPreview] = useState('')
  const [alt, setAlt] = useState('')
  const [progress, setProgress] = useState(0)
  const [message, setMessage] = useState('')
  const [stagedId, setStagedId] = useState<string>()
  const selection = useRef(0)
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview)
    },
    [preview],
  )
  async function choose(candidate?: File) {
    if (busy) return
    const attempt = ++selection.current
    setMessage('')
    setProgress(0)
    setFile(undefined)
    setStagedId(undefined)
    setPreview('')
    if (!candidate || busy || images.length >= 4) return
    try {
      await validateImage(candidate)
      if (attempt === selection.current) {
        setFile(candidate)
        setPreview(URL.createObjectURL(candidate))
      }
    } catch {
      if (attempt === selection.current)
        setMessage('Elegí una imagen JPEG, PNG o WebP válida de hasta 5 MiB.')
    }
  }
  async function upload() {
    if (!file || !alt.trim() || busy || images.length >= 4) return
    onBusy(true)
    setMessage('')
    setProgress(0)
    try {
      const id = stagedId ?? (await stageCatalogImage(file, productId, setProgress))
      setStagedId(id)
      setProgress(100)
      const result = await finishCatalogImage(id)
      change([...images, { ...result, alt: alt.trim() }])
      setFile(undefined)
      setStagedId(undefined)
      setPreview('')
      setAlt('')
      setMessage('Imagen verificada. Guardá el producto para asociarla al catálogo.')
    } catch (error) {
      if (error instanceof AdminApiError && error.message === 'upload-expired') {
        setStagedId(undefined)
        setMessage('La subida expiró. Reintentá para crear una nueva.')
      } else if (error instanceof AdminApiError && error.message === 'upload-rate-limit') {
        setMessage('Alcanzaste el límite de subidas por hora. Volvé a intentar más tarde.')
      } else if (
        error instanceof AdminApiError &&
        ['invalid-image-content', 'image-metadata-mismatch'].includes(error.message)
      ) {
        setFile(undefined)
        setPreview('')
        setStagedId(undefined)
        setMessage('La imagen no pudo decodificarse o supera los límites. Seleccioná otro archivo.')
      } else {
        setMessage('No pudimos subir o verificar la imagen. Podés reintentar con el mismo archivo.')
      }
    } finally {
      onBusy(false)
    }
  }
  return (
    <fieldset className="space-y-3 rounded border border-vault-border p-3">
      <legend className="px-2 font-display text-3xl">Imágenes</legend>
      <p className="text-sm text-vault-secondary">
        {images.length} de 4 · JPEG, PNG o WebP · hasta 5 MiB
      </p>
      {images.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2">
          {images.map((image, i) => (
            <li key={i} className="space-y-2 rounded bg-vault-background p-3">
              <img src={image.url} alt={image.alt} className="h-24 w-full object-contain" />
              <Input
                label={'Texto alternativo de imagen ' + (i + 1)}
                value={image.alt}
                maxLength={200}
                required
                disabled={busy}
                onChange={(event) =>
                  change(
                    images.map((item, index) =>
                      index === i ? { ...item, alt: event.target.value } : item,
                    ),
                  )
                }
              />
              <div className="flex flex-wrap gap-1">
                {i === 0 ? (
                  <span className="inline-flex min-h-11 items-center px-2 text-vault-gold">
                    Principal
                  </span>
                ) : (
                  <Button
                    disabled={busy}
                    variant="secondary"
                    onClick={() => change([image, ...images.filter((_, index) => index !== i)])}
                  >
                    Hacer principal
                  </Button>
                )}
                <Button
                  disabled={busy}
                  variant="ghost"
                  onClick={() => change(images.filter((_, index) => i !== index))}
                >
                  Quitar referencia
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {!uploadsEnabled && (
        <p className="text-sm text-vault-secondary">La subida de imágenes está deshabilitada.</p>
      )}
      {uploadsEnabled && images.length < 4 && (
        <div
          className="space-y-2 rounded border border-dashed border-vault-border p-3"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault()
            void choose(event.dataTransfer.files[0])
          }}
        >
          <Input
            label="Seleccionar imagen o arrastrarla aquí"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={busy}
            onChange={(event) => void choose(event.target.files?.[0])}
          />
          {file && (
            <>
              <img src={preview} alt="Vista previa de la imagen" className="h-28 object-contain" />
              <Input
                label="Texto alternativo de la nueva imagen"
                value={alt}
                disabled={busy}
                maxLength={200}
                onChange={(event) => setAlt(event.target.value)}
              />
              <Button
                disabled={busy || !alt.trim()}
                variant="secondary"
                onClick={() => void upload()}
              >
                Subir imagen
              </Button>
              {busy && (
                <div>
                  <label htmlFor="image-progress">Subida de imagen</label>{' '}
                  <progress id="image-progress" max={100} value={progress} />
                </div>
              )}
            </>
          )}
        </div>
      )}
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
    </fieldset>
  )
}
