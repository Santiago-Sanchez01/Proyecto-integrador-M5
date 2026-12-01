import { ButtonLink } from '../../components/ui/Controls'
import { Breadcrumbs, Container } from '../../components/ui/Layout'

export default function PendingPage({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <Container className="pb-16 pt-5">
      <Breadcrumbs items={[{ label: title }]} />
      <section className="rounded-lg border border-vault-border bg-vault-surface p-8 text-center sm:p-14">
        <h1 className="text-5xl">{title}</h1>
        <p className="mb-6 mt-3 text-vault-secondary">{description}</p>
        <ButtonLink to="/shop">Explorar catálogo</ButtonLink>
      </section>
    </Container>
  )
}
