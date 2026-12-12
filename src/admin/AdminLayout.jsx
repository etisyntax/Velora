import { useEffect, useState } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'

const NAV = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/orders', label: 'Orders', badge: true },
  { to: '/admin/products', label: 'Products' },
  { to: '/admin/customers', label: 'Customers' },
  { to: '/admin/discounts', label: 'Discounts' },
  { to: '/admin/homepage', label: 'Homepage' },
]

export default function AdminLayout() {
  const { ready, user, isAdmin, profile, signOut } = useAuth()
  const [pending, setPending] = useState(0)
  const { pathname } = useLocation()

  useEffect(() => window.scrollTo(0, 0), [pathname])

  // Orders that still need action (paid, not yet shipped)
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
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-md text-center">
          <h1 className="display text-4xl">Admins only</h1>
          <p className="mt-3 text-muted">This account does not have access to the store dashboard.</p>
          <Link to="/" className="btn mt-7">Back to the shop</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-wrap bg-[#F3F1EE]">
      <aside className="w-full bg-ink px-4 py-6 text-white lg:w-[248px] lg:py-7">
        <div className="flex items-center justify-between lg:block">
          <div>
            <Link to="/admin" className="display block px-3 text-[22px] font-black tracking-[0.3em]">VELORA</Link>
            <div className="px-3 pt-1.5 text-[11px] uppercase tracking-[0.14em] text-[#9A948C] lg:pb-7">Store admin</div>
          </div>
          <Link to="/" className="px-3 text-sm text-[#D8D3CB] underline lg:hidden">View store</Link>
        </div>
        <nav className="mt-4 flex gap-0.5 overflow-x-auto lg:mt-0 lg:flex-col" aria-label="Admin">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `flex min-h-11 flex-none items-center justify-between gap-3 px-3 text-sm transition-colors ${
                  isActive ? 'bg-paper font-semibold text-ink' : 'text-[#D8D3CB] hover:text-white'
                }`
              }
            >
              {n.label}
              {n.badge && pending > 0 && (
                <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-white">{pending}</span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="mt-10 hidden border-t border-[#2C2A27] px-3 pt-4 text-[13px] leading-relaxed text-[#BDB7AE] lg:block">
          Signed in as<br />
          <b className="break-all text-white">{profile?.email || user.email}</b>
          <div className="mt-3 flex gap-4">
            <Link to="/" className="text-[#D8D3CB] underline">View store</Link>
            <button onClick={signOut} className="text-[#D8D3CB] underline">Sign out</button>
          </div>
        </div>
      </aside>
      <main key={pathname} className="page min-w-0 flex-[999_1_560px] px-5 pb-16 pt-8 md:px-10">
        <Outlet />
      </main>
    </div>
  )
}

export function PageHead({ title, sub, children }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="display text-3xl md:text-4xl">{title}</h1>
        {sub && <div className="mt-1.5 text-sm text-muted">{sub}</div>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  )
}
