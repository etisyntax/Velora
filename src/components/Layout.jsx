import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useWishlist } from '../context/WishlistContext'
import { useAuth } from '../context/AuthContext'
import { naira, FREE_DELIVERY_OVER } from '../lib/store'

const NAV = [
  { to: '/shop?new=1', label: 'New in' },
  { to: '/shop?gender=women', label: 'Women' },
  { to: '/shop?gender=men', label: 'Men' },
  { to: '/shop?category=footwear', label: 'Footwear' },
  { to: '/shop?category=accessories', label: 'Accessories' },
  { to: '/shop?sale=1', label: 'Sale', accent: true },
]

function Header() {
  const { count } = useCart()
  const wishlist = useWishlist()
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const location = useLocation()

  useEffect(() => setOpen(false), [location])

  const current = location.pathname + location.search

  return (
    <header className="border-b border-line bg-paper">
      <div className="wrap flex min-h-[72px] items-center justify-between gap-4">
        <button
          className="flex h-11 w-11 items-center justify-center lg:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>

        <nav className="hidden flex-wrap gap-6 text-sm font-medium lg:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link
              key={n.label}
              to={n.to}
              className={`${n.accent ? 'text-accent' : 'hover:text-accent'} ${current === n.to ? 'border-b border-ink' : ''}`}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <Link to="/" className="display text-2xl font-black tracking-[0.32em] md:text-[28px]" aria-label="VELORA home">
          VELORA
        </Link>

        <div className="flex items-center gap-5 text-sm font-medium">
          <NavLink to={user ? '/account' : '/signin'} className="hidden hover:text-accent sm:inline">
            Account
          </NavLink>
          <NavLink to="/wishlist" className="hidden hover:text-accent sm:inline">
            Wishlist ({wishlist.count})
          </NavLink>
          <NavLink to="/bag" className="hover:text-accent">
            Bag ({count})
          </NavLink>
        </div>
      </div>

      {open && (
        <nav className="wrap flex flex-col border-t border-line py-3 lg:hidden" aria-label="Mobile">
          {NAV.map((n) => (
            <Link key={n.label} to={n.to} className={`py-3 text-base ${n.accent ? 'text-accent' : ''}`}>
              {n.label}
            </Link>
          ))}
          <Link to={user ? '/account' : '/signin'} className="py-3 text-base">Account</Link>
          <Link to="/wishlist" className="py-3 text-base">Wishlist ({wishlist.count})</Link>
        </nav>
      )}
    </header>
  )
}

function Footer() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="wrap flex flex-wrap justify-between gap-12 pb-10 pt-16">
        <div className="max-w-md flex-1 basis-80">
          <div className="display text-2xl font-black tracking-[0.32em]">VELORA</div>
          <p className="mt-4 text-[15px] leading-relaxed text-body">
            New drops, early access to sales and the occasional good playlist.
          </p>
          <form className="mt-5 flex" onSubmit={(e) => e.preventDefault()}>
            <label htmlFor="newsletter" className="sr-only">Email address</label>
            <input id="newsletter" type="email" placeholder="Email address" className="field min-w-0 flex-1 border-ink border-r-0" />
            <button className="btn">Join</button>
          </form>
        </div>
        <div className="flex flex-wrap gap-14 text-sm">
          <div className="flex flex-col gap-3">
            <span className="kicker">Shop</span>
            <Link to="/shop?new=1">New in</Link>
            <Link to="/shop?gender=women">Women</Link>
            <Link to="/shop?gender=men">Men</Link>
            <Link to="/shop?sale=1">Sale</Link>
          </div>
          <div className="flex flex-col gap-3">
            <span className="kicker">Help</span>
            <Link to="/account">Track an order</Link>
            <Link to="/account">Returns</Link>
            <a href="mailto:hello@velora.ng">Contact us</a>
          </div>
        </div>
      </div>
      <div className="wrap pb-8 text-[13px] text-muted">© {new Date().getFullYear()} VELORA. All rights reserved.</div>
    </footer>
  )
}

export default function Layout() {
  const { pathname } = useLocation()
  useEffect(() => window.scrollTo(0, 0), [pathname])

  return (
    <div className="flex min-h-screen flex-col">
      <div className="bg-ink px-4 py-2.5 text-center text-xs uppercase tracking-[0.12em] text-white">
        Free delivery on orders over {naira(FREE_DELIVERY_OVER)} · Easy returns within 14 days
      </div>
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
