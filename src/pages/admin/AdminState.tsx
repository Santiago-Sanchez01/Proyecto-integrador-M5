import { Button } from '../../components/ui/Controls'
import { Feedback } from '../../components/ui/Layout'
export function AdminLoading() {
  return (
    <div role="status" className="space-y-3 py-3">
      <p>Cargando datos…</p>
      {[1, 2, 3].map((n) => (
        <div
          key={n}
          aria-hidden
          className="h-11 rounded bg-vault-surface motion-safe:animate-pulse"
        />
      ))}
    </div>
  )
}
export function AdminError({ retry }: { retry: () => void }) {
  return (
    <Feedback kind="error" title="No pudimos cargar los datos">
      <Button onClick={retry}>Reintentar</Button>
    </Feedback>
  )
}
