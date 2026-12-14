import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useWishlist } from '../context/WishlistContext'
import { useAuth } from '../context/AuthContext'
import BagDrawer from './BagDrawer'
import Icon from './Icon'

const NAV = [
  { to: '/shop?new=1', label: 'New in' },
  { to: '/shop?gender=women', label: 'Women' },
  { to: '/shop?gender=men', label: 'Men' },
  { to: '/shop?category=footwear', label: 'Footwear' },
  { to: '/shop?category=accessories', label: 'Accessories' },
  { to: '/shop?sale=1', label: 'Sale', accent: true },
]

// Laptop header shows only the main three; the rest sit under More
const MAIN = [NAV[1], NAV[2], NAV[5]]
const MORE = [NAV[0], NAV[3], NAV[4], { to: '/shop', label: 'Shop everything' }]

function Ticker() {
  const items = ['Free delivery over ₦100,000', 'Easy returns within 14 days', 'First order? VELORA10 for 10% off', 'Secure checkout with Paystack']
  return (
    <div className="overflow-hidden bg-espresso py-2.5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#E9E1D4]">
      <div className="marquee flex w-max">
        {[0, 1].map((k) => (
          <div key={k} className="flex shrink-0" aria-hidden={k === 1}>
            {items.map((t) => (
              <span key={t} className="flex items-center whitespace-nowrap px-6">
                {t}<span className="ml-12 text-brass">✦</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

function MenuDrawer({ open, onClose }) {
  const { user, isAdmin } = useAuth()
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <button className="page absolute inset-0 h-full w-full bg-ink/40" aria-label="Close menu" onClick={onClose} />
      <aside className="drawer-left absolute left-0 top-0 flex h-full w-[86%] max-w-sm flex-col bg-paper">
        <div className="flex items-center justify-between px-5 py-4">
          <span className="font-display text-xl font-normal tracking-[0.24em]">VELORA</span>
          <button onClick={onClose} aria-label="Close menu" className="flex h-11 w-11 items-center justify-center rounded-full bg-cream"><Icon name="close" /></button>
        </div>
        <nav className="flex flex-col px-5 pt-4" aria-label="Categories">
          {NAV.map((n, i) => (
            <Link key={n.label} to={n.to} onClick={onClose} className={`rise group flex items-baseline gap-4 border-b border-line py-4 ${n.accent ? 'text-accent' : ''}`} style={{ animationDelay: `${120 + i * 45}ms` }}>
              <span className="num w-6 text-[11px] text-muted">{String(i + 1).padStart(2, '0')}</span>
              <span className="font-display text-[32px] leading-none tracking-[-0.02em] transition-transform duration-300 group-hover:translate-x-1 group-hover:italic">{n.label}</span>
            </Link>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-2 p-5">
          {isAdmin && <Link to="/admin" onClick={onClose} className="btn-accent">Admin dashboard</Link>}
          <Link to={user ? '/account' : '/signin'} onClick={onClose} className="btn-ghost">{user ? 'My account' : 'Sign in or create account'}</Link>
        </div>
      </aside>
    </div>
  )
}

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

  return (
    <>
      <header className={`sticky top-0 z-40 transition-all duration-300 ${scrolled ? 'bg-paper/85 shadow-[0_10px_30px_rgba(20,17,16,0.06)] backdrop-blur-lg' : 'bg-paper'}`}>
        <div className={`wrap grid grid-cols-[1fr_auto_1fr] items-center transition-all duration-300 ${scrolled ? 'h-14' : 'h-16 md:h-[72px]'}`}>
          <div className="flex items-center">
            <button className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}>
              <Icon name="menu" size={22} />
            </button>
            <nav className="hidden items-center gap-1 text-[13px] font-medium lg:flex" aria-label="Main">
              {MAIN.map((n) => (
                <Link key={n.label} to={n.to} className={`rounded-full px-3.5 py-2 transition-colors hover:bg-cream ${current === n.to ? 'bg-cream' : ''} ${n.accent ? 'text-accent' : ''}`}>
                  {n.label}
                </Link>
              ))}
              <div className="group relative">
                <button className="flex items-center gap-1.5 rounded-full px-3.5 py-2 transition-colors hover:bg-cream group-focus-within:bg-cream" aria-haspopup="true">
                  More
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true" className="transition-transform group-hover:rotate-180"><path d="M6 9l6 6 6-6" /></svg>
                </button>
                <div className="invisible absolute left-0 top-full z-50 pt-2 opacity-0 transition-all duration-200 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                  <div className="w-56 rounded-2xl bg-cream p-2 shadow-[0_18px_40px_rgba(20,17,16,0.12)]">
                    {MORE.map((n) => (
                      <Link key={n.label} to={n.to} className="flex items-center justify-between rounded-xl px-3 py-2.5 hover:bg-paper">
                        {n.label}<Icon name="arrow" size={14} />
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </nav>
          </div>

          <Link to="/" aria-label="VELORA home" className={`font-display font-normal tracking-[0.26em] transition-all duration-300 ${scrolled ? 'text-xl' : 'text-[22px] md:text-[26px]'}`} style={{ paddingLeft: '0.26em' }}>
            VELORA
          </Link>

          <div className="flex items-center justify-end gap-1 text-[13px] font-medium">
            <Link to="/shop" aria-label="Search the shop" className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full lg:hidden"><Icon name="search" /></Link>
            {isAdmin && <Link to="/admin" className="mr-2 hidden rounded-full bg-accent px-3.5 py-1.5 text-xs font-semibold text-cream hover:bg-accent-dark lg:inline">Admin</Link>}
            <NavLink to={user ? '/account' : '/signin'} className="hidden items-center gap-2 rounded-full px-3 py-2 hover:bg-cream lg:flex"><Icon name="user" size={18} />{user ? 'Account' : 'Sign in'}</NavLink>
            <NavLink to="/wishlist" aria-label={`Wishlist, ${wishlist.count} saved`} className="hidden items-center gap-2 rounded-full px-3 py-2 hover:bg-cream lg:flex"><Icon name="heart" size={18} /><span className="num">{wishlist.count}</span></NavLink>
            <NavLink to="/bag" className="ml-1 hidden items-center gap-2 rounded-full bg-ink px-4 py-2 text-cream hover:bg-accent lg:flex">
              <Icon name="bag" size={18} />Bag <span key={count} className="num inline-block animate-[rise_.4s_ease]">{count}</span>
            </NavLink>
          </div>
        </div>
      </header>
      <MenuDrawer open={open} onClose={() => setOpen(false)} />
    </>
  )
}

// Phone tab bar, so the main destinations are always one tap away
function TabBar() {
  const { count } = useCart()
  const { user } = useAuth()
  const { pathname } = useLocation()
  const tabs = [
    { to: '/', icon: 'home', label: 'Home', on: pathname === '/' },
    { to: '/shop', icon: 'grid', label: 'Shop', on: pathname.startsWith('/shop') || pathname.startsWith('/product') },
    { to: '/wishlist', icon: 'heart', label: 'Saved', on: pathname === '/wishlist' },
    { to: '/bag', icon: 'bag', label: 'Bag', on: pathname === '/bag', badge: count },
    { to: user ? '/account' : '/signin', icon: 'user', label: user ? 'Me' : 'Sign in', on: pathname === '/account' || pathname === '/signin' },
  ]
  return (
    <nav aria-label="Shop" className="safe-bottom fixed inset-x-3 bottom-3 z-40 rounded-[22px] bg-ink/95 shadow-[0_14px_34px_rgba(20,17,16,0.28)] backdrop-blur lg:hidden">
      <div className="flex h-16 items-center justify-around">
        {tabs.map((t) => (
          <Link key={t.label} to={t.to} aria-current={t.on ? 'page' : undefined} className={`relative flex min-w-14 flex-col items-center gap-1 text-[10px] font-semibold ${t.on ? 'text-brass' : 'text-[#A39A8F]'}`}>
            <Icon name={t.icon} size={21} fill={t.on && t.icon === 'heart' ? 'currentColor' : 'none'} />
            {t.label}
            {t.badge > 0 && <span className="num absolute -top-1 right-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brass px-1 text-[10px] font-medium text-ink">{t.badge}</span>}
          </Link>
        ))}
      </div>
    </nav>
  )
}

function Footer() {
  return (
    <footer className="mt-24 rounded-t-[32px] bg-espresso pb-28 text-[#E9E1D4] md:mt-32 md:rounded-t-[48px] lg:pb-0">
      <div className="wrap flex flex-wrap justify-between gap-12 pt-14 md:pt-20">
        <div className="max-w-md flex-1 basis-80">
          <div className="font-display text-3xl font-normal tracking-[-0.02em] text-cream md:text-4xl">Dressed for<br />the long days.</div>
          <p className="mt-4 text-[15px] leading-relaxed text-[#B8AEA2]">New drops, early access to sales and the occasional good playlist.</p>
          <form className="mt-6 flex rounded-full bg-[#2E2520] p-1.5" onSubmit={(e) => e.preventDefault()}>
            <label htmlFor="newsletter" className="sr-only">Email address</label>
            <input id="newsletter" type="email" placeholder="Email address" className="h-11 min-w-0 flex-1 bg-transparent px-4 text-[15px] text-cream outline-none placeholder:text-[#8C8278]" />
            <button className="h-11 rounded-full bg-brass px-5 text-sm font-semibold text-ink hover:bg-cream">Join</button>
          </form>
        </div>
        <div className="flex flex-wrap gap-14 text-sm">
          <div className="flex flex-col gap-3">
            <span className="kicker text-[#8C8278]">Shop</span>
            <Link to="/shop?new=1" className="hover:text-brass">New in</Link>
            <Link to="/shop?gender=women" className="hover:text-brass">Women</Link>
            <Link to="/shop?gender=men" className="hover:text-brass">Men</Link>
            <Link to="/shop?sale=1" className="hover:text-brass">Sale</Link>
          </div>
          <div className="flex flex-col gap-3">
            <span className="kicker text-[#8C8278]">Help</span>
            <Link to="/account" className="hover:text-brass">Track an order</Link>
            <Link to="/delivery-returns" className="hover:text-brass">Delivery and returns</Link>
            <a href="mailto:hello@velora.ng" className="hover:text-brass">Contact us</a>
          </div>
          <div className="flex flex-col gap-3">
            <span className="kicker text-[#8C8278]">Legal</span>
            <Link to="/privacy" className="hover:text-brass">Privacy policy</Link>
            <Link to="/terms" className="hover:text-brass">Terms of sale</Link>
          </div>
        </div>
      </div>
      <div className="wrap mt-14 flex flex-wrap justify-between gap-2 border-t border-white/10 py-6 text-[12px] text-[#8C8278] md:mt-20">
        <span>© 2026 VELORA. All rights reserved.</span>
        <span>Made in Abuja · Photos from <a href="https://unsplash.com" target="_blank" rel="noreferrer" className="underline hover:text-brass">Unsplash</a></span>
      </div>
    </footer>
  )
}

export default function Layout() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="flex min-h-screen flex-col">
      <Ticker />
      <Header />
      <main key={pathname} className="page flex-1">
        <Outlet />
      </main>
      <Footer />
      <TabBar />
      <BagDrawer />
    </div>
  )
}
