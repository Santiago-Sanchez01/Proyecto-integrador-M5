import { Badge, Button, Input, PasswordInput, Select } from '../components/ui/Controls'
import {
  Breadcrumbs,
  Container,
  Feedback,
  SectionHeading,
  SkeletonGrid,
} from '../components/ui/Layout'

export default function PlaygroundPage() {
  return (
    <Container className="space-y-6 py-8">
      <Breadcrumbs items={[{ label: 'Componentes' }]} />
      <h1 className="text-5xl">Componentes de la tienda</h1>
      <SectionHeading title="Controles" />
      <div className="flex flex-wrap gap-2">
        <Button>Principal</Button>
        <Button variant="secondary">Secundario</Button>
        <Button disabled>Deshabilitado</Button>
        <Badge tone="gold">Destacado</Badge>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Input label="Correo electrónico" type="email" />
        <PasswordInput label="Contraseña" />
        <Select label="Categoría">
          <option>Cómics</option>
        </Select>
      </div>
      <Feedback kind="empty" title="No hay resultados" />
      <Feedback kind="error" title="No pudimos cargar el catálogo" />
      <SkeletonGrid />
    </Container>
  )
}
