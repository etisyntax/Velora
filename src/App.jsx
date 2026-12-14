import { Suspense } from 'react'
import lazyPage from './lib/lazyPage'
import ErrorBoundary from './components/ErrorBoundary'
import { Link, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Shop from './pages/Shop'
import Product from './pages/Product'
import Bag from './pages/Bag'
import Wishlist from './pages/Wishlist'
import SignIn from './pages/SignIn'
import Account from './pages/Account'
import Checkout from './pages/Checkout'
import { Privacy, Terms, DeliveryReturns } from './pages/Legal'
import OrderConfirmed from './pages/OrderConfirmed'

// The admin is loaded only when someone opens it, so shoppers never download it
const AdminLayout = lazyPage(() => import('./admin/AdminLayout'))
const Overview = lazyPage(() => import('./admin/Overview'))
const AdminProducts = lazyPage(() => import('./admin/Products'))
const ProductEdit = lazyPage(() => import('./admin/ProductEdit'))
const AdminOrders = lazyPage(() => import('./admin/Orders'))
const Customers = lazyPage(() => import('./admin/Customers'))
const Discounts = lazyPage(() => import('./admin/Discounts'))
const Homepage = lazyPage(() => import('./admin/Homepage'))

function NotFound() {
  return (
    <div className="wrap py-24">
      <h1 className="display text-5xl">Page not found</h1>
      <p className="mt-3 text-muted">The page you are looking for has moved or never existed.</p>
      <Link to="/" className="btn mt-7">Back home</Link>
    </div>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
    <Suspense fallback={<div className="p-10 text-muted">Loading…</div>}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="shop" element={<Shop />} />
          <Route path="product/:slug" element={<Product />} />
          <Route path="bag" element={<Bag />} />
          <Route path="wishlist" element={<Wishlist />} />
          <Route path="signin" element={<SignIn />} />
          <Route path="account" element={<Account />} />
          <Route path="checkout" element={<Checkout />} />
          <Route path="order/:number" element={<OrderConfirmed />} />
          <Route path="privacy" element={<Privacy />} />
          <Route path="terms" element={<Terms />} />
          <Route path="delivery-returns" element={<DeliveryReturns />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="admin" element={<AdminLayout />}>
          <Route index element={<Overview />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="products/:id" element={<ProductEdit />} />
          <Route path="customers" element={<Customers />} />
          <Route path="discounts" element={<Discounts />} />
          <Route path="homepage" element={<Homepage />} />
        </Route>
      </Routes>
    </Suspense>
    </ErrorBoundary>
  )
}
