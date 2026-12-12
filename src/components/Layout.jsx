import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useWishlist } from '../context/WishlistContext'
import { useAuth } from '../context/AuthContext'
import { naira, FREE_DELIVERY_OVER } from '../lib/store'
import BagDrawer from './BagDrawer'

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
  const { user, isAdmin } = useAuth()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()
  const current = location.pathname + location.search

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close the mobile menu after navigating
  const [lastPath, setLastPath] = useState(current)
  if (lastPath !== current) {
    setLastPath(current)
    setOpen(false)
  }

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-all duration-300 ${
        scrolled ? 'border-line bg-paper/90 shadow-[0_8px_30px_rgba(0,0,0,0.06)] backdrop-blur-md' : 'border-line bg-paper'
      }`}
    >
      <div className={`wrap flex items-center justify-between gap-4 transition-all duration-300 ${scrolled ? 'min-h-[60px]' : 'min-h-[72px]'}`}>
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
              className={`relative py-1 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:bg-current after:transition-transform after:duration-300 ${
                current === n.to ? 'after:scale-x-100' : 'after:scale-x-0 hover:after:scale-x-100'
              } ${n.accent ? 'text-accent' : ''}`}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <Link
          to="/"
          className={`display font-black tracking-[0.32em] transition-all duration-300 ${scrolled ? 'text-xl md:text-2xl' : 'text-2xl md:text-[28px]'}`}
          aria-label="VELORA home"
        >
          VELORA
        </Link>

        <div className="flex items-center gap-5 text-sm font-medium">
          {isAdmin && (
            <Link to="/admin" className="hidden bg-ink px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.1em] text-white hover:bg-accent sm:inline">
              Admin
            </Link>
          )}
          <NavLink to={user ? '/account' : '/signin'} className="hidden hover:text-accent sm:inline">
            {user ? 'Account' : 'Sign in'}
          </NavLink>
          <Link to={user ? '/account' : '/signin'} aria-label={user ? 'Account' : 'Sign in'} className="flex h-11 w-9 items-center justify-center sm:hidden">
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>
          </Link>
          <NavLink to="/wishlist" className="hidden hover:text-accent sm:inline">
            Wishlist ({wishlist.count})
          </NavLink>
          <NavLink to="/bag" className="hover:text-accent">
            Bag (<span key={count} className="inline-block animate-[rise_.4s_ease]">{count}</span>)
          </NavLink>
        </div>
      </div>

      {open && (
        <nav className="wrap flex flex-col border-t border-line bg-paper py-3 lg:hidden" aria-label="Mobile">
          {NAV.map((n) => (
            <Link key={n.label} to={n.to} className={`py-3 text-base ${n.accent ? 'text-accent' : ''}`}>
              {n.label}
            </Link>
          ))}
          <Link to={user ? '/account' : '/signin'} className="mt-2 border-t border-line pt-5 pb-3 text-base font-semibold">{user ? 'My account' : 'Sign in or create account'}</Link>
          <Link to="/wishlist" className="py-3 text-base">Wishlist ({wishlist.count})</Link>
          {isAdmin && <Link to="/admin" className="py-3 text-base font-semibold">Admin dashboard</Link>}
        </nav>
      )}
    </header>
  )
}

function Footer() {
  return (
    <footer className="mt-28 bg-ink text-white">
      <div className="overflow-hidden border-b border-white/10 py-10">
        <div className="marquee flex w-max gap-16 whitespace-nowrap">
          {Array.from({ length: 2 }, (_, k) => (
            <div key={k} className="display flex gap-16 text-6xl font-black text-white/90 md:text-8xl" aria-hidden={k === 1}>
              <span>VELORA</span><span className="text-white/25">Winter 26</span>
              <span>VELORA</span><span className="text-white/25">Quiet Hours</span>
              <span>VELORA</span><span className="text-white/25">Made to move</span>
            </div>
          ))}
        </div>
      </div>
      <div className="wrap flex flex-wrap justify-between gap-12 pb-10 pt-16">
        <div className="max-w-md flex-1 basis-80">
          <p className="text-[15px] leading-relaxed text-[#CFCAC2]">
            New drops, early access to sales and the occasional good playlist.
          </p>
          <form className="mt-5 flex" onSubmit={(e) => e.preventDefault()}>
            <label htmlFor="newsletter" className="sr-only">Email address</label>
            <input id="newsletter" type="email" placeholder="Email address" className="h-12 min-w-0 flex-1 border border-white/30 bg-transparent px-3.5 text-[15px] text-white outline-none placeholder:text-white/50 focus:border-white" />
            <button className="btn bg-white text-ink hover:text-white">Join</button>
          </form>
        </div>
        <div className="flex flex-wrap gap-14 text-sm">
          <div className="flex flex-col gap-3">
            <span className="kicker text-white/60">Shop</span>
            <Link to="/shop?new=1" className="hover:text-white/70">New in</Link>
            <Link to="/shop?gender=women" className="hover:text-white/70">Women</Link>
            <Link to="/shop?gender=men" className="hover:text-white/70">Men</Link>
            <Link to="/shop?sale=1" className="hover:text-white/70">Sale</Link>
          </div>
          <div className="flex flex-col gap-3">
            <span className="kicker text-white/60">Help</span>
            <Link to="/account" className="hover:text-white/70">Track an order</Link>
            <Link to="/account" className="hover:text-white/70">Returns</Link>
            <a href="mailto:hello@velora.ng" className="hover:text-white/70">Contact us</a>
          </div>
        </div>
      </div>
      <div className="wrap pb-8 text-[13px] text-white/50">© 2026 VELORA. All rights reserved.</div>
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
      <main key={pathname} className="page flex-1">
        <Outlet />
      </main>
      <Footer />
      <BagDrawer />
    </div>
  )
}
