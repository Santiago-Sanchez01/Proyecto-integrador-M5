import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, ChevronRight, PackageOpen } from 'lucide-react'

export function Container({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`mx-auto w-full max-w-vault px-4 sm:px-8 lg:px-12 ${className}`}>
      {children}
    </div>
  )
}

export function SectionHeading({
  title,
  eyebrow,
  action,
}: {
  title: string
  eyebrow?: string
  action?: ReactNode
}) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && (
          <p className="mb-1 text-xs font-bold uppercase tracking-[.22em] text-vault-gold">
            {eyebrow}
          </p>
        )}
        <h2 className="text-4xl tracking-wide sm:text-5xl">{title}</h2>
      </div>
      {action}
    </div>
  )
}

export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Ruta de navegación" className="mb-6 text-sm text-vault-secondary">
      <ol className="flex flex-wrap items-center gap-x-2">
        {[{ label: 'Inicio', to: '/' }, ...items].map(({ label, to }, index) => (
          <li className="flex items-center gap-2" key={index}>
            {index > 0 && <ChevronRight size={14} aria-hidden />}
            {to ? (
              <Link className="inline-flex min-h-11 items-center hover:text-vault-gold" to={to}>
                {label}
              </Link>
            ) : (
              <span aria-current="page">{label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

export function Feedback({
  kind,
  title,
  children,
}: {
  kind: 'empty' | 'error'
  title: string
  children?: ReactNode
}) {
  const Icon = kind === 'error' ? AlertCircle : PackageOpen
  return (
    <div
      role={kind === 'error' ? 'alert' : undefined}
      className="rounded-lg border border-vault-border bg-vault-surface px-5 py-12 text-center"
    >
      <Icon className="mx-auto mb-3 text-vault-gold" aria-hidden />
      <p className="mb-2 text-lg font-semibold">{title}</p>
      <div className="text-vault-secondary">{children}</div>
    </div>
  )
}

export function SkeletonGrid({
  count = 4,
  label = 'Cargando productos',
}: {
  count?: number
  label?: string
}) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {Array.from({ length: count }, (_, index) => (
          <div
            key={index}
            className="aspect-[3/4] rounded-lg border border-vault-border bg-vault-surface motion-safe:animate-pulse"
          />
        ))}
      </div>
    </div>
  )
}
