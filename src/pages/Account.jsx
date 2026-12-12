import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { naira } from '../lib/store'

export const STAGES = ['processing', 'confirmed', 'shipped', 'out_for_delivery', 'delivered']
export const STAGE_LABEL = {
  processing: 'Processing',
  confirmed: 'Confirmed',
  shipped: 'Shipped',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}
const CHIP = {
  processing: 'bg-[#FFF1D6] text-[#7A4B00]',
  confirmed: 'bg-[#EEE8F6] text-[#4B2E7A]',
  shipped: 'bg-[#E6EEF8] text-[#1F3F6B]',
  out_for_delivery: 'bg-[#F3E6DC] text-[#7A3A14]',
  delivered: 'bg-[#E5F0E7] text-ok',
  cancelled: 'bg-[#F1EFEB] text-[#4A453F]',
}

const when = (d) => new Date(d).toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

function Timeline({ order }) {
  const history = order.history || []
  const current = STAGES.indexOf(order.status)
  return (
    <ol className="flex flex-col">
      {STAGES.map((s, i) => {
        const done = i <= current
        const log = history.find((h) => h.status === s)
        return (
          <li key={s} className="relative flex gap-4 pb-6 last:pb-0">
            {i < STAGES.length - 1 && <span className={`absolute left-[7px] top-5 h-full w-0.5 ${i < current ? 'bg-ink' : 'bg-line'}`} aria-hidden="true" />}
            <span className={`relative z-10 mt-0.5 h-4 w-4 flex-none rounded-full ${i === current ? 'border-4 border-ink bg-white' : done ? 'bg-ink' : 'border-2 border-field bg-white'}`} aria-hidden="true" />
            <div className={`text-sm ${done ? '' : 'text-muted'}`}>
              <b>{STAGE_LABEL[s]}</b>
              {log && <div className="mt-0.5 text-muted">{when(log.created_at)}</div>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

export default function Account() {
  const { user, profile, loading, signOut } = useAuth()
  const [orders, setOrders] = useState(null)

  useEffect(() => {
    if (!user) return
    supabase
      .from('orders')
      .select('*, items:order_items(*), history:order_status_history(status, created_at)')
      .eq('payment_status', 'paid')
      .order('created_at', { ascending: false })
      .then(({ data }) => setOrders(data || []))
  }, [user])

  if (loading) return <div className="wrap py-24 text-muted">Loading…</div>
  if (!user) return <Navigate to="/signin?next=/account" replace />

  const firstName = (profile?.full_name || '').split(' ')[0]
  const active = (orders || []).find((o) => !['delivered', 'cancelled'].includes(o.status))
  const past = (orders || []).filter((o) => o !== active)

  return (
    <div className="wrap pb-10 pt-12">
      <div className="kicker text-muted">My account</div>
      <h1 className="display mt-2.5 text-5xl md:text-[56px]">Hi{firstName ? `, ${firstName}` : ''}</h1>

      <div className="mt-10 flex flex-wrap gap-14">
        <nav className="flex w-full flex-row flex-wrap gap-0.5 md:w-56 md:flex-col" aria-label="Account">
          <Link to="/account" className="flex min-h-11 items-center bg-ink px-3.5 text-[15px] text-white">Orders</Link>
          <Link to="/wishlist" className="flex min-h-11 items-center px-3.5 text-[15px] hover:text-accent">Wishlist</Link>
          <button onClick={signOut} className="flex min-h-11 items-center px-3.5 text-left text-[15px] text-muted hover:text-accent">Sign out</button>
        </nav>

        <section className="min-w-0 flex-[999_1_560px]">
          {orders === null && <p className="text-muted">Loading your orders…</p>}
          {orders?.length === 0 && (
            <div className="border border-line bg-white p-8">
              <h2 className="display text-2xl">No orders yet</h2>
              <p className="mt-2 text-muted">When you place an order, you can track it here from processing to your door.</p>
              <Link to="/shop" className="btn mt-6">Start shopping</Link>
            </div>
          )}

          {active && (
            <>
              <h2 className="display mb-5 text-2xl">Current order</h2>
              <div className="flex flex-wrap border border-line bg-white">
                <div className="flex-1 basis-80 border-line p-7 md:border-r">
                  <div className="flex flex-wrap justify-between gap-2">
                    <b className="text-[17px]">{active.order_number}</b>
                    <span className={`px-2 py-1 text-[11px] font-bold uppercase tracking-[0.08em] ${CHIP[active.status]}`}>{STAGE_LABEL[active.status]}</span>
                  </div>
                  <div className="mt-1.5 text-sm text-muted">Placed {when(active.created_at)} · {naira(active.total)}</div>
                  <ul className="mt-5 flex flex-col gap-1.5 text-sm">
                    {active.items.map((it) => <li key={it.id}>{it.product_name} · {it.colour} {it.size} × {it.quantity}</li>)}
                  </ul>
                  <div className="mt-5 text-sm leading-relaxed">
                    <span className="kicker mb-1 block">Delivering to</span>
                    {active.shipping_address}, {active.shipping_city}, {active.shipping_state}
                  </div>
                  {active.tracking_number && (
                    <div className="mt-4 text-sm">{active.courier ? `Courier: ${active.courier} · ` : ''}Tracking no. {active.tracking_number}</div>
                  )}
                </div>
                <div className="flex-1 basis-80 p-7">
                  <div className="kicker mb-5">Tracking</div>
                  <Timeline order={active} />
                </div>
              </div>
            </>
          )}

          {past.length > 0 && (
            <>
              <h2 className="display mb-2 mt-14 text-2xl">Purchase history</h2>
              {past.map((o) => (
                <div key={o.id} className="flex flex-wrap items-center gap-5 border-b border-line py-5">
                  <div className="flex-1 basis-56 text-sm">
                    <b className="text-[15px]">{o.order_number}</b> · {o.items.length} {o.items.length === 1 ? 'item' : 'items'}
                    <div className="mt-1 text-muted">{when(o.created_at)} · {naira(o.total)}</div>
                  </div>
                  <span className={`px-2 py-1 text-[11px] font-bold uppercase tracking-[0.08em] ${CHIP[o.status]}`}>{STAGE_LABEL[o.status]}</span>
                </div>
              ))}
            </>
          )}
        </section>
      </div>
    </div>
  )
}
