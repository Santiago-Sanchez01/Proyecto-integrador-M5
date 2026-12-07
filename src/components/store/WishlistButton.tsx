import { Heart } from 'lucide-react'
import { useWishlist } from '../../contexts/wishlist-context'

export default function WishlistButton({
  id,
  name,
  className = '',
}: {
  id: string
  name: string
  className?: string
}) {
  const wishlist = useWishlist()
  const saved = wishlist.ids.includes(id)
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={(saved ? 'Quitar de Mi Bóveda: ' : 'Guardar en Mi Bóveda: ') + name}
      disabled={wishlist.loading || wishlist.busy}
      onClick={() => wishlist.toggle(id)}
      className={
        'grid size-11 shrink-0 place-items-center rounded-md border border-vault-border bg-vault-background text-vault-gold hover:border-vault-gold focus-visible:outline focus-visible:outline-2 focus-visible:outline-vault-gold disabled:opacity-60 ' +
        className
      }
    >
      <Heart size={19} aria-hidden fill={saved ? 'currentColor' : 'none'} />
    </button>
  )
}
