export const PLACEHOLDER_IMAGE = '/images/catalog-placeholder.svg'

export function ProductImage({
  url,
  alt,
  className = '',
  eager = false,
}: {
  url?: string
  alt: string
  className?: string
  eager?: boolean
}) {
  const fallbackAlt = alt ? 'Imagen provisoria de ' + alt : ''
  return (
    <img
      src={url || PLACEHOLDER_IMAGE}
      alt={url && url !== PLACEHOLDER_IMAGE ? alt : fallbackAlt}
      className={className}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={(event) => {
        if (event.currentTarget.getAttribute('src') !== PLACEHOLDER_IMAGE) {
          event.currentTarget.src = PLACEHOLDER_IMAGE
          event.currentTarget.alt = fallbackAlt
        }
      }}
    />
  )
}
