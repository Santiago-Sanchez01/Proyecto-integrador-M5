import type { Product } from '../../types'
import { useCart } from '../../contexts/cart-context'
import { MAX_CART_QUANTITY } from '../../constants/cart'
import { Button } from '../ui/Controls'

export default function AddToCartButton({ product }: { product: Product }) {
  const cart = useCart()
  const quantity = cart.items.find(({ productId }) => productId === product.id)?.quantity ?? 0
  const blocked = !cart.canEdit
  return (
    <Button
      className="mt-3 w-full"
      variant="secondary"
      aria-label={'Agregar ' + product.name + ' al carrito'}
      disabled={blocked || quantity >= Math.min(product.stock, MAX_CART_QUANTITY)}
      onClick={() => cart.addItem(product)}
    >
      {product.stock === 0
        ? 'Agotado'
        : quantity >= Math.min(product.stock, MAX_CART_QUANTITY)
          ? 'Stock en carrito'
          : 'Agregar'}
    </Button>
  )
}
