import { useState } from 'react'
import { ChevronDown, Heart, Menu, Search, ShoppingBag, UserRound, X } from 'lucide-react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import Logo from '../common/Logo'
import { useCart } from '../../contexts/cart-context'
import { CATEGORY_LABELS, SUBCATEGORIES_BY_CATEGORY } from '../../constants/categories'
import { catalogUrl } from '../../utils/catalog-query'
import { subcategoryLabels } from '../../constants/catalog-labels'
import { Container } from '../ui/Layout'

const linkClass = 'inline-flex min-h-11 items-center gap-2 text-sm hover:text-vault-gold'
const iconClass =
  'grid size-11 place-items-center rounded-md hover:bg-vault-surface hover:text-vault-gold'

function SearchForm({ onNavigate }: { onNavigate?: () => void }) {
  const navigate = useNavigate()
  return (
    <form
      role="search"
      aria-label="Buscar productos"
      className="flex min-w-0 items-center rounded-md border border-vault-border bg-vault-surface"
      onSubmit={(event) => {
        event.preventDefault()
        const value = String(new FormData(event.currentTarget).get('q') ?? '').trim()
        navigate(value ? catalogUrl({ q: value }) : '/shop')
        onNavigate?.()
      }}
    >
      <input
        name="q"
        type="search"
        maxLength={200}
        placeholder="Buscar productos"
        aria-label="Buscar productos por nombre"
        className="min-h-11 min-w-0 flex-1 rounded-l-md bg-transparent pl-3 text-sm"
      />
      <button className={iconClass} type="submit" aria-label="Buscar">
        <Search size={18} aria-hidden />
      </button>
    </form>
  )
}

function CategoryMenu({ onNavigate }: { onNavigate: () => void }) {
  return (
    <div className="grid gap-5 sm:grid-cols-3">
      {Object.entries(CATEGORY_LABELS).map(([category, label]) => (
        <div key={category}>
          <Link
            className="inline-flex min-h-11 items-center font-semibold text-vault-gold"
            to={catalogUrl({ category })}
            onClick={onNavigate}
          >
            {label}
          </Link>
          <ul>
            {Object.entries(SUBCATEGORIES_BY_CATEGORY)
              .find(([key]) => key === category)?.[1]
              .map((subcategory) => (
                <li key={subcategory}>
                  <Link
                    onClick={onNavigate}
                    className={linkClass}
                    to={catalogUrl({ category, subcategory })}
                  >
                    {subcategoryLabels[subcategory]}
                  </Link>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

function NavigationHeader() {
  const cart = useCart()
  const [menu, setMenu] = useState<'desktop' | 'mobile' | null>(null)
  const close = () => setMenu(null)
  return (
    <header
      className="relative z-20 border-b border-vault-border bg-vault-background"
      onKeyDown={(event) => {
        if (menu && event.key === 'Escape') {
          document.getElementById(menu + '-menu-toggle')?.focus()
          close()
        }
      }}
    >
      <p className="border-b border-vault-border bg-vault-surface px-4 py-2 text-center text-xs font-semibold uppercase tracking-[.16em] text-vault-gold">
        Tu universo geek, en un solo lugar
      </p>
      <Container className="flex items-center justify-between gap-2 py-3 sm:gap-4">
        <Logo />
        <nav aria-label="Navegación principal" className="hidden items-center gap-5 md:flex">
          <NavLink to="/" className={linkClass} end>
            Inicio
          </NavLink>
          <NavLink to="/shop" className={linkClass}>
            Catálogo
          </NavLink>
          <button
            id="desktop-menu-toggle"
            type="button"
            className={linkClass}
            onClick={() => setMenu(menu === 'desktop' ? null : 'desktop')}
            aria-expanded={menu === 'desktop'}
            aria-controls="desktop-categories"
          >
            Categorías <ChevronDown size={16} aria-hidden />
          </button>
        </nav>
        <div className="hidden min-w-0 max-w-60 flex-1 lg:block">
          <SearchForm />
        </div>
        <div className="flex shrink-0">
          <Link className={iconClass} to="/wishlist" aria-label="Mi Bóveda">
            <Heart size={21} aria-hidden />
          </Link>
          <Link className={iconClass} to="/account" aria-label="Mi cuenta">
            <UserRound size={21} aria-hidden />
          </Link>
          <button
            type="button"
            className={iconClass + ' relative'}
            onClick={cart.openDrawer}
            aria-haspopup="dialog"
            aria-expanded={cart.drawerOpen}
            aria-label={`Ver carrito (${cart.summary.totalItems} ${cart.summary.totalItems === 1 ? 'unidad' : 'unidades'})`}
          >
            <ShoppingBag size={21} aria-hidden />
            {cart.summary.totalItems > 0 && (
              <span
                aria-hidden
                className="absolute right-0 top-0 min-w-5 rounded-full bg-vault-gold px-1 text-xs font-bold text-vault-background"
              >
                {cart.summary.totalItems}
              </span>
            )}
          </button>
          <button
            id="mobile-menu-toggle"
            type="button"
            className={iconClass + ' md:hidden'}
            aria-label={menu === 'mobile' ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={menu === 'mobile'}
            aria-controls="mobile-navigation"
            onClick={() => setMenu(menu === 'mobile' ? null : 'mobile')}
          >
            {menu === 'mobile' ? <X aria-hidden /> : <Menu aria-hidden />}
          </button>
        </div>
      </Container>
      <div className="hidden md:block lg:hidden">
        <Container className="pb-3">
          <SearchForm />
        </Container>
      </div>
      <div
        id="desktop-categories"
        hidden={menu !== 'desktop'}
        className="absolute inset-x-0 top-full border-y border-vault-border bg-vault-surface shadow-xl max-md:!hidden"
      >
        <Container className="py-5">
          <CategoryMenu onNavigate={close} />
        </Container>
      </div>
      <nav
        id="mobile-navigation"
        aria-label="Navegación móvil"
        hidden={menu !== 'mobile'}
        className="border-t border-vault-border md:!hidden"
      >
        <Container className="space-y-3 py-4">
          <SearchForm onNavigate={close} />
          <div className="flex gap-5">
            <NavLink to="/" className={linkClass} onClick={close}>
              Inicio
            </NavLink>
            <NavLink to="/shop" className={linkClass} onClick={close}>
              Catálogo
            </NavLink>
          </div>
          <CategoryMenu onNavigate={close} />
        </Container>
      </nav>
    </header>
  )
}

export default function Header() {
  const location = useLocation()
  return <NavigationHeader key={location.key} />
}
