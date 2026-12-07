import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AppProviders from '../contexts/AppProviders'
import StoreLayout from '../layouts/StoreLayout'
import HomePage from '../pages/store/HomePage'
import NotFoundPage from '../pages/store/NotFoundPage'
import { AdminRoute, GuestRoute, ProtectedRoute } from './AuthRoutes'

const AuthPage = lazy(() => import('../pages/auth/AuthPage'))
const CheckoutPage = lazy(() => import('../pages/checkout/CheckoutPage'))
const OrdersPage = lazy(() => import('../pages/orders/OrdersPage'))
const OrderDetailPage = lazy(() => import('../pages/orders/OrderDetailPage'))
const AccountPage = lazy(() => import('../pages/auth/AccountPage'))
const ShopPage = lazy(() => import('../pages/store/ShopRoute'))
const ProductDetailPage = lazy(() => import('../pages/store/ProductDetailPage'))
const CartPage = lazy(() => import('../pages/store/CartPage'))
const WishlistPage = lazy(() => import('../pages/store/WishlistPage'))
const PlaygroundPage = import.meta.env.DEV ? lazy(() => import('../pages/PlaygroundPage')) : null
const AdminLayout = lazy(() => import('../layouts/AdminLayout'))
const AdminDashboard = lazy(() => import('../pages/admin/AdminDashboard'))
const AdminProducts = lazy(() =>
  import('../pages/admin/AdminLists').then((module) => ({ default: module.AdminProducts })),
)
const AdminOrders = lazy(() =>
  import('../pages/admin/AdminLists').then((module) => ({ default: module.AdminOrders })),
)
const AdminProductForm = lazy(() => import('../pages/admin/AdminProductForm'))
const AdminOrderDetail = lazy(() => import('../pages/admin/AdminOrderDetail'))

export default function AppRouter() {
  return (
    <BrowserRouter>
      <AppProviders>
        <Routes>
          <Route element={<StoreLayout />}>
            <Route index element={<HomePage />} />
            <Route path="shop" element={<ShopPage />} />
            <Route path="products/:id" element={<ProductDetailPage />} />
            <Route path="cart" element={<CartPage />} />
            <Route path="wishlist" element={<WishlistPage />} />
            <Route element={<GuestRoute />}>
              <Route path="login" element={<AuthPage key="login" mode="login" />} />
              <Route path="register" element={<AuthPage key="register" mode="register" />} />
              <Route path="forgot-password" element={<AuthPage key="reset" mode="reset" />} />
            </Route>
            <Route element={<ProtectedRoute />}>
              <Route path="account" element={<AccountPage />} />
              <Route path="checkout" element={<CheckoutPage />} />
              <Route path="orders" element={<OrdersPage />} />
              <Route path="orders/:id" element={<OrderDetailPage />} />
            </Route>
            {PlaygroundPage && (
              <Route
                path="dev/components"
                element={
                  <Suspense>
                    <PlaygroundPage />
                  </Suspense>
                }
              />
            )}
            <Route path="*" element={<NotFoundPage />} />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route element={<AdminRoute />}>
              <Route
                path="admin"
                element={
                  <Suspense fallback={<p role="status">Cargando administración…</p>}>
                    <AdminLayout />
                  </Suspense>
                }
              >
                <Route index element={<AdminDashboard />} />
                <Route path="products" element={<AdminProducts />} />
                <Route path="products/new" element={<AdminProductForm />} />
                <Route path="products/:id/edit" element={<AdminProductForm />} />
                <Route path="orders" element={<AdminOrders />} />
                <Route path="orders/:id" element={<AdminOrderDetail />} />
              </Route>
            </Route>
          </Route>
        </Routes>
      </AppProviders>
    </BrowserRouter>
  )
}
