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
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
