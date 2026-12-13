import { useEffect, useState } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import Icon from '../components/Icon'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'

const GROUPS = [
  {
    title: 'Store',
    items: [
      { to: '/admin', label: 'Overview', icon: 'grid', end: true },
      { to: '/admin/orders', label: 'Orders', icon: 'bag', badge: true },
      { to: '/admin/products', label: 'Products', icon: 'shirt' },
      { to: '/admin/customers', label: 'Customers', icon: 'users' },
    ],
  },
  {
    title: 'Marketing',
    items: [
      { to: '/admin/discounts', label: 'Discounts', icon: 'tag' },
      { to: '/admin/homepage', label: 'Homepage', icon: 'layout' },
    ],
  },
]

const initialsOf = (name, email) =>
  (name || email || '?').split(/[\s@.]+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase()

export default function AdminLayout() {
  const { ready, user, isAdmin, profile, signOut } = useAuth()
  const [pending, setPending] = useState(0)
  const [moreOpen, setMoreOpen] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
    setMoreOpen(false)
  }, [pathname])

  // Paid orders that still need packing or confirming
  useEffect(() => {
    if (!isAdmin) return
    supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('payment_status', 'paid')
      .in('status', ['processing', 'confirmed'])
      .then(({ count }) => setPending(count || 0))
  }, [isAdmin, pathname])

  if (!ready) return <div className="p-10 text-muted">Loading…</div>
  if (!user) return <Navigate to="/signin?next=/admin" replace />
  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper p-6">
        <div className="max-w-md rounded-[32px] bg-cream p-10 text-center">
          <h1 className="display text-4xl">Admins only</h1>
          <p className="mt-3 text-muted">This account does not have access to the store dashboard.</p>
          <Link to="/" className="btn mt-7">Back to the shop</Link>
        </div>
      </div>
    )
  }

  const name = profile?.full_name || user.user_metadata?.full_name || ''
  const initials = initialsOf(name, user.email)

  return (
    <div className="min-h-screen bg-paper lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-[264px] flex-none flex-col bg-ink p-4 text-[#E9E1D4] lg:flex">
        <div className="sticky top-4 flex min-h-[calc(100vh-2rem)] flex-col">
          <Link to="/admin" className="flex items-center gap-2.5 px-3 pb-8 pt-3">
            <span className="font-display text-[21px] font-extrabold tracking-[0.24em] text-cream">VELORA</span>
            <span className="pill bg-brass text-ink">Admin</span>
          </Link>
          <nav className="flex flex-col gap-6" aria-label="Admin">
            {GROUPS.map((g) => (
              <div key={g.title}>
                <div className="kicker px-3 pb-2 text-[#7D7368]">{g.title}</div>
                <div className="flex flex-col gap-1">
                  {g.items.map((n) => (
                    <NavLink
                      key={n.to}
                      to={n.to}
                      end={n.end}
                      className={({ isActive }) =>
                        `flex h-11 items-center gap-3 rounded-2xl px-3 text-sm transition-colors ${isActive ? 'bg-cream font-semibold text-ink' : 'text-[#B8AEA2] hover:bg-white/5 hover:text-cream'}`
                      }
                    >
                      <Icon name={n.icon} size={18} />
                      <span className="flex-1">{n.label}</span>
                      {n.badge && pending > 0 && <span className="num rounded-full bg-accent px-2 py-0.5 text-[11px] text-cream">{pending}</span>}
                    </NavLink>
                  ))}
                </div>
              </div>
            ))}
          </nav>
          <div className="mt-auto rounded-3xl bg-white/5 p-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-brass text-sm font-bold text-ink">{initials}</span>
              <span className="min-w-0 flex-1 text-[13px] leading-tight">
                <b className="block truncate text-cream">{name || 'Store owner'}</b>
                <span className="block truncate text-[#8C8278]">{profile?.email || user.email}</span>
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <Link to="/" className="flex h-9 items-center justify-center gap-1.5 rounded-full bg-white/5 hover:bg-white/10"><Icon name="store" size={14} />Store</Link>
              <button onClick={signOut} className="flex h-9 items-center justify-center gap-1.5 rounded-full bg-white/5 hover:bg-white/10"><Icon name="logout" size={14} />Sign out</button>
            </div>
          </div>
        </div>
      </aside>

      {/* Phone top bar */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between bg-paper/90 px-4 backdrop-blur-lg lg:hidden">
        <Link to="/admin" className="flex items-center gap-2">
          <span className="font-display text-lg font-extrabold tracking-[0.22em]">VELORA</span>
          <span className="pill bg-ink text-brass">Admin</span>
        </Link>
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brass text-[13px] font-bold">{initials}</span>
      </header>

      <main key={pathname} className="page min-w-0 flex-1 px-4 pb-32 pt-2 md:px-8 lg:px-10 lg:pb-14 lg:pt-8">
        <Outlet />
      </main>

      {/* Phone tab bar */}
      <nav aria-label="Admin" className="safe-bottom fixed inset-x-3 bottom-3 z-40 rounded-[22px] bg-ink shadow-[0_14px_34px_rgba(20,17,16,0.3)] lg:hidden">
        <div className="flex h-16 items-center justify-around">
          {[GROUPS[0].items[0], GROUPS[0].items[1], GROUPS[0].items[2], GROUPS[0].items[3]].map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `relative flex min-w-14 flex-col items-center gap-1 text-[10px] font-semibold ${isActive ? 'text-brass' : 'text-[#A39A8F]'}`}>
              <Icon name={n.icon} size={21} />
              {n.label}
              {n.badge && pending > 0 && <span className="num absolute -top-1 right-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[10px] text-cream">{pending}</span>}
            </NavLink>
          ))}
          <button onClick={() => setMoreOpen(true)} className={`flex min-w-14 flex-col items-center gap-1 text-[10px] font-semibold ${['/admin/discounts', '/admin/homepage'].some((p) => pathname.startsWith(p)) ? 'text-brass' : 'text-[#A39A8F]'}`}>
            <Icon name="more" size={21} />More
          </button>
        </div>
      </nav>

      {moreOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="More">
          <button className="page absolute inset-0 h-full w-full bg-ink/40" aria-label="Close" onClick={() => setMoreOpen(false)} />
          <div className="sheet safe-bottom absolute inset-x-0 bottom-0 rounded-t-[28px] bg-paper p-4 pb-6">
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-field" />
            <div className="grid grid-cols-2 gap-2">
              {GROUPS[1].items.map((n) => (
                <Link key={n.to} to={n.to} className="flex flex-col gap-6 rounded-3xl bg-cream p-4 text-sm font-semibold">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-paper text-accent"><Icon name={n.icon} /></span>{n.label}
                </Link>
              ))}
              <Link to="/" className="flex flex-col gap-6 rounded-3xl bg-cream p-4 text-sm font-semibold"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-paper"><Icon name="store" /></span>View store</Link>
              <button onClick={signOut} className="flex flex-col gap-6 rounded-3xl bg-cream p-4 text-left text-sm font-semibold"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-paper"><Icon name="logout" /></span>Sign out</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export function PageHead({ title, sub, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {sub && <div className="mb-1 text-sm text-muted">{sub}</div>}
        <h1 className="font-display text-[30px] font-extrabold tracking-[-0.02em] md:text-[40px]">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  )
}
