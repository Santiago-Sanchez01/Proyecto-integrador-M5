import { Link } from 'react-router-dom'
import Logo from '../common/Logo'
import { Container } from '../ui/Layout'
import { CATEGORY_LABELS } from '../../constants/categories'
import { catalogUrl } from '../../utils/catalog-query'

const linkClass = 'flex min-h-11 items-center text-sm text-vault-secondary hover:text-vault-gold'

export default function Footer() {
  return (
    <footer className="border-t border-vault-border bg-vault-surface">
      <Container className="py-10">
        <div className="grid gap-6 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo size="sm" />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-vault-secondary">
              Todos los universos. Una sola bóveda. Descubrí tu próxima historia y coleccioná lo
              extraordinario.
            </p>
          </div>
          <nav aria-label="Navegación del pie de página">
            <h2 className="text-2xl tracking-wide text-vault-gold">Explorá la bóveda</h2>
            <Link to="/" className={linkClass}>
              Inicio
            </Link>
            <Link to="/shop" className={linkClass}>
              Catálogo
            </Link>
            {Object.entries(CATEGORY_LABELS).map(([category, label]) => (
              <Link key={category} className={linkClass} to={catalogUrl({ category })}>
                {label}
              </Link>
            ))}
          </nav>
          <nav aria-label="Cuenta y compra">
            <h2 className="text-2xl tracking-wide text-vault-gold">Tu cuenta</h2>
            <Link to="/account" className={linkClass}>
              Mi cuenta
            </Link>
            <Link to="/cart" className={linkClass}>
              Mi carrito
            </Link>
          </nav>
        </div>
        <p className="mt-8 max-w-3xl border-t border-vault-border pt-5 text-sm leading-relaxed text-vault-secondary">
          COMIC VAULT es un proyecto educativo independiente. Las compras son simuladas y no generan
          cobros ni envíos reales. COMIC VAULT no tiene afiliación oficial, patrocinio ni aval de
          las marcas, editoriales, fabricantes o titulares representados. Las marcas y obras
          pertenecen a sus respectivos titulares.
        </p>
        <p className="mt-3 text-xs text-vault-secondary">
          © {new Date().getFullYear()} Comic Vault · Argentina. Proyecto académico de e-commerce.
        </p>
      </Container>
    </footer>
  )
}
