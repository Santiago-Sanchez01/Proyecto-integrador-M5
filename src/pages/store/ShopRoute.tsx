import ProductsProvider from '../../contexts/ProductsProvider'
import ShopPage from './ShopPage'

export default function ShopRoute() {
  return (
    <ProductsProvider>
      <ShopPage />
    </ProductsProvider>
  )
}
