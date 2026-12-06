import { FirebaseError } from 'firebase/app'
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
export function AdminError({ retry, error }: { retry: () => void; error?: unknown }) {
  const code = error instanceof FirebaseError ? error.code : undefined
  return (
    <Feedback kind="error" title="No pudimos cargar los datos">
      {code && (
        <p className="text-sm">
          Código de Firebase <code>{code}</code>
        </p>
      )}
      <Button onClick={retry}>Reintentar</Button>
    </Feedback>
  )
}
