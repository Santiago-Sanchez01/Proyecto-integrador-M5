import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AppProviders from '../contexts/AppProviders'
import StoreLayout from '../layouts/StoreLayout'
import HomePage from '../pages/store/HomePage'
import NotFoundPage from '../pages/store/NotFoundPage'
import PendingPage from '../pages/store/PendingPage'
import { AdminRoute, GuestRoute, ProtectedRoute } from './AuthRoutes'

const AuthPage = lazy(() => import('../pages/auth/AuthPage'))
const AccountPage = lazy(() => import('../pages/auth/AccountPage'))
const ShopPage = lazy(() => import('../pages/store/ShopRoute'))
const ProductDetailPage = lazy(() => import('../pages/store/ProductDetailPage'))
const CartPage = lazy(() => import('../pages/store/CartPage'))
const PlaygroundPage = import.meta.env.DEV ? lazy(() => import('../pages/PlaygroundPage')) : null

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
            <Route element={<GuestRoute />}>
              <Route path="login" element={<AuthPage key="login" mode="login" />} />
              <Route path="register" element={<AuthPage key="register" mode="register" />} />
              <Route path="forgot-password" element={<AuthPage key="reset" mode="reset" />} />
            </Route>
            <Route element={<ProtectedRoute />}>
              <Route path="account" element={<AccountPage />} />
              <Route
                path="checkout"
                element={
                  <PendingPage
                    title="Finalizar compra"
                    description="El checkout todavía no está habilitado."
                  />
                }
              />
              <Route
                path="orders"
                element={
                  <PendingPage
                    title="Mis pedidos"
                    description="El historial de pedidos todavía no está habilitado."
                  />
                }
              />
              <Route
                path="orders/:id"
                element={
                  <PendingPage
                    title="Detalle del pedido"
                    description="La consulta de pedidos todavía no está habilitada."
                  />
                }
              />
              <Route element={<AdminRoute />}>
                <Route
                  path="admin"
                  element={
                    <PendingPage
                      title="Administración"
                      description="El panel administrativo todavía no está habilitado."
                    />
                  }
                />
              </Route>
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
        </Routes>
      </AppProviders>
    </BrowserRouter>
  )
}
