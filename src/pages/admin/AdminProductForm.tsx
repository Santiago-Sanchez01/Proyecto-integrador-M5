import { useCallback, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button, ButtonLink, Input, Select } from '../../components/ui/Controls'
import { Feedback } from '../../components/ui/Layout'
import { SUBCATEGORIES_BY_CATEGORY, PRODUCT_CATEGORIES } from '../../constants/categories'
import { getCatalogEntry } from '../../services/admin-data'
import type { ProductRevision } from '../../services/admin-data'
import { productDocument } from '../../data/documents'
import { AdminApiError, adminRequest } from '../../services/admin-api'
import { useRequest } from '../../hooks/useRequest'
import type { Product, ProductCategory } from '../../types'
import {
  availableCategories,
  parseAdminProduct,
  productSpecFields,
} from '../../utils/admin-product-form'
import AdminImageEditor from './AdminImageEditor'
import { AdminError, AdminLoading } from './AdminState'

function ProductForm({ product, revision }: { product?: Product; revision?: ProductRevision }) {
  const [productId] = useState(() => product?.id ?? crypto.randomUUID())
  const [category, setCategory] = useState<ProductCategory>(product?.category ?? 'comics')
  const [images, setImages] = useState(product?.images ?? [])
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [saved, setSaved] = useState(false)
  const navigate = useNavigate()
  const initialSpecs = product?.category === category ? Object.entries(product.specifications) : []
  function defaultSpec(name: string) {
    const value: unknown = initialSpecs.find(([key]) => key === name)?.[1]
    if (Array.isArray(value)) return value.join(', ')
    return typeof value === 'string' || typeof value === 'number' ? value : ''
  }
  return (
    <section className="space-y-4">
      <h1 className="text-5xl">{product ? 'Editar producto' : 'Nuevo producto'}</h1>
      {notice && (
        <p role={saved ? 'status' : 'alert'} className="rounded border border-vault-border p-3">
          {notice}
        </p>
      )}
      <form
        className="space-y-4 rounded border border-vault-border bg-vault-surface p-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (saving || uploading || saved) return
          const form = new FormData(event.currentTarget)
          setNotice('')
          let next: Product
          try {
            next = parseAdminProduct(form, category, images, product, productId)
          } catch {
            setNotice('Revisá los importes, stock, imágenes y especificaciones de la categoría.')
            return
          }
          setSaving(true)
          const fields = Object.fromEntries(
            Object.entries(productDocument(next)).filter(
              ([key]) => key !== 'createdAt' && key !== 'updatedAt',
            ),
          )
          void adminRequest('products', { id: next.id, fields, revision: revision ?? null })
            .then(() => {
              setSaved(true)
              setNotice('Producto guardado.')
            })
            .catch((error: unknown) => {
              setNotice(
                error instanceof AdminApiError && error.message === 'conflict'
                  ? 'El producto cambió después de abrirlo. Revisá la versión actual antes de guardar, especialmente el stock.'
                  : 'No pudimos guardar el producto. Revisá los datos y volvé a intentar.',
              )
            })
            .finally(() => setSaving(false))
        }}
      >
        <fieldset className="space-y-4" disabled={saving || saved}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              name="name"
              label="Nombre"
              defaultValue={product?.name}
              required
              maxLength={200}
            />
            <Input
              name="brand"
              label="Marca"
              defaultValue={product?.brand}
              required
              maxLength={200}
            />
            <Input
              name="franchise"
              label="Franquicia"
              defaultValue={product?.franchise}
              required
              maxLength={200}
            />
            <Input
              name="price"
              label="Precio en pesos argentinos"
              inputMode="decimal"
              defaultValue={product ? (product.priceInCents / 100).toFixed(2) : undefined}
              required
            />
            <Input
              name="stock"
              label="Stock"
              type="number"
              min={0}
              max={1_000_000}
              step={1}
              defaultValue={product?.stock ?? 0}
              required
            />
            <Input
              name="characterIds"
              label="IDs de personajes separados por coma"
              defaultValue={product?.characterIds.join(', ')}
            />
            <Input
              name="collectionIds"
              label="IDs de colecciones separados por coma"
              defaultValue={product?.collectionIds.join(', ')}
            />
            <Select
              label="Categoría"
              value={category}
              onChange={(event) => {
                const selected = Object.values(PRODUCT_CATEGORIES).find(
                  (value) => value === event.target.value,
                )
                if (selected) setCategory(selected)
              }}
            >
              {availableCategories.map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </Select>
            <Select
              key={category}
              label="Subcategoría"
              name="subcategory"
              defaultValue={product?.category === category ? product.subcategory : ''}
              required
            >
              <option value="">Seleccioná una subcategoría</option>
              {SUBCATEGORIES_BY_CATEGORY[category].map((value) => (
                <option value={value} key={value}>
                  {value.replace(/-/g, ' ')}
                </option>
              ))}
            </Select>
          </div>
          <label className="block">
            Descripción
            <textarea
              name="description"
              defaultValue={product?.description}
              rows={4}
              required
              maxLength={5000}
              className="mt-2 block w-full rounded border border-vault-border bg-vault-background p-3"
            />
          </label>
          <div className="flex flex-wrap gap-6">
            <label className="flex min-h-11 items-center gap-2">
              <input type="checkbox" name="active" defaultChecked={product?.active ?? true} />{' '}
              Activo en catálogo
            </label>
            <label className="flex min-h-11 items-center gap-2">
              <input type="checkbox" name="featured" defaultChecked={product?.featured ?? false} />{' '}
              Destacado
            </label>
          </div>
          <fieldset
            key={category}
            className="grid gap-3 rounded border border-vault-border p-3 sm:grid-cols-2"
          >
            <legend className="px-2 font-display text-3xl">Especificaciones</legend>
            {productSpecFields[category].map(([key, label, required]) => (
              <Input
                key={key}
                label={label}
                name={key}
                required={required}
                defaultValue={defaultSpec(key)}
              />
            ))}
            {category === 'collectibles' && (
              <label className="flex min-h-11 items-center gap-2">
                <input
                  name="limitedEdition"
                  type="checkbox"
                  defaultChecked={
                    product?.category === 'collectibles' &&
                    product.specifications.limitedEdition === true
                  }
                />{' '}
                Edición limitada
              </label>
            )}
          </fieldset>
          <AdminImageEditor
            productId={productId}
            uploadsEnabled={
              import.meta.env.VITE_CATALOG_UPLOADS_ENABLED === 'true' ||
              (import.meta.env.DEV && import.meta.env.VITE_FIREBASE_USE_EMULATORS === 'true')
            }
            images={images}
            change={setImages}
            busy={uploading}
            onBusy={setUploading}
          />
        </fieldset>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={saving || uploading || saved}>
            {saving ? 'Guardando…' : 'Guardar producto'}
          </Button>
          {saved ? (
            <Button onClick={() => void navigate('/admin/products')}>Volver a productos</Button>
          ) : (
            <ButtonLink variant="secondary" to="/admin/products">
              Volver a productos
            </ButtonLink>
          )}
        </div>
      </form>
    </section>
  )
}
export default function AdminProductForm() {
  const { id } = useParams()
  const fetcher = useCallback(() => (id ? getCatalogEntry(id) : Promise.resolve(null)), [id])
  const { state, retry } = useRequest(id ?? 'new', fetcher)
  if (!id) return <ProductForm key="new" />
  if (state.status === 'loading') return <AdminLoading />
  if (state.status === 'error') return <AdminError retry={retry} />
  if (!state.data) return <Feedback kind="empty" title="Producto inexistente" />
  return <ProductForm key={id} {...state.data} />
}
