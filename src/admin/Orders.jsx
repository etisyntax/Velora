import { useEffect, useMemo, useState } from 'react'
import useLock from '../lib/useLock'
import { supabase } from '../lib/supabase'
import { naira } from '../lib/store'
import { CHIP, STAGES, STAGE_LABEL, day, when } from '../lib/orders'
import { PageHead } from './AdminLayout'

const TABS = ['all', 'processing', 'confirmed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled']

export default function Orders() {
  const [orders, setOrders] = useState(null)
  const [tab, setTab] = useState('all')
  const [q, setQ] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [draft, setDraft] = useState(null)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState(null)
  const lock = useLock()

  function load() {
    return supabase
      .from('orders')
      .select('*, items:order_items(*), history:order_status_history(status, created_at)')
      .eq('payment_status', 'paid')
      .order('created_at', { ascending: false })
      .then(({ data }) => setOrders(data || []))
  }
  useEffect(() => { load() }, [])

  const list = useMemo(() => {
    let l = orders || []
    if (tab !== 'all') l = l.filter((o) => o.status === tab)
    const term = q.trim().toLowerCase()
    if (term) l = l.filter((o) => o.order_number.toLowerCase().includes(term) || o.shipping_name.toLowerCase().includes(term) || o.email.toLowerCase().includes(term))
    return l
  }, [orders, tab, q])

  const selected = (orders || []).find((o) => o.id === selectedId) || null

  function pick(o) {
    setSelectedId(o.id)
    setDraft({ status: o.status, courier: o.courier || '', tracking_number: o.tracking_number || '' })
    setMsg(null)
  }

  async function save() {
    setSaving(true)
    setMsg(null)
    const { error } = await supabase
      .from('orders')
      .update({ status: draft.status, courier: draft.courier || null, tracking_number: draft.tracking_number || null })
      .eq('id', selected.id)
    setSaving(false)
    if (error) return setMsg({ ok: false, text: error.message })
    setMsg({ ok: true, text: 'Saved. The customer sees the new status in their account.' })
    load()
  }

  const count = (t) => (!orders ? '' : t === 'all' ? orders.length : orders.filter((o) => o.status === t).length)

  return (
    <>
      <PageHead title="Orders" sub={orders ? `${orders.filter((o) => ['processing', 'confirmed'].includes(o.status)).length} need action` : 'Loading'} />

      <div className="mt-6 flex flex-wrap items-start gap-4">
        <div className="a-card min-w-0 flex-[999_1_520px] overflow-hidden p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-3 py-3 md:px-4">
            <div className="flex flex-wrap gap-1" role="tablist">
              {TABS.map((t) => (
                <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`h-9 rounded-full px-3 text-sm transition-colors ${tab === t ? 'bg-ink font-semibold text-cream' : 'hover:bg-paper'}`}>
                  {t === 'all' ? 'All' : STAGE_LABEL[t]} ({count(t)})
                </button>
              ))}
            </div>
            <label htmlFor="oq" className="sr-only">Search orders</label>
            <input id="oq" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order, name or email" className="a-field h-10 w-56" />
          </div>
          <div className="overflow-x-auto">
            <table className="a-table min-w-[640px]">
              <thead>
                <tr>
                  <th scope="col" style={{ width: '18%' }}>Order</th>
                  <th scope="col" style={{ width: '26%' }}>Customer</th>
                  <th scope="col" style={{ width: '16%' }}>Date</th>
                  <th scope="col" style={{ width: '10%' }}>Items</th>
                  <th scope="col" style={{ width: '14%' }}>Total</th>
                  <th scope="col" style={{ width: '16%' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {list.map((o) => {
                  const on = o.id === selectedId
                  return (
                    <tr key={o.id} onClick={() => pick(o)} className={`cursor-pointer ${on ? 'bg-paper' : 'hover:bg-paper/60'}`}>
                      <th scope="row" className="font-semibold" style={on ? { boxShadow: 'inset 3px 0 0 #111' } : undefined}>
                        <button type="button" onClick={() => pick(o)} className="font-semibold underline-offset-2 hover:underline">{o.order_number}</button>
                      </th>
                      <td>{o.shipping_name}</td>
                      <td>{day(o.created_at)}</td>
                      <td>{o.items.reduce((n, i) => n + i.quantity, 0)}</td>
                      <td>{naira(o.total)}</td>
                      <td><span className={`chip ${CHIP[o.status]}`}>{STAGE_LABEL[o.status]}</span></td>
                    </tr>
                  )
                })}
                {orders && list.length === 0 && (
                  <tr><td colSpan={6} className="py-10 text-center text-muted">{orders.length ? 'No orders match.' : 'No paid orders yet. They appear here once checkout is live.'}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <aside className="a-card flex-1 basis-80">
          {!selected ? (
            <p className="text-sm text-muted">Select an order to see its details and update its delivery status.</p>
          ) : (
            <>
              <div className="flex items-baseline justify-between gap-2">
                <b className="text-lg">{selected.order_number}</b>
                <span className="text-[13px] text-muted">{when(selected.created_at)}</span>
              </div>
              <div className="mt-3.5 text-sm leading-relaxed">
                {selected.shipping_name} · {selected.shipping_phone}<br />
                {selected.email}<br />
                {selected.shipping_address}, {selected.shipping_city}, {selected.shipping_state}
              </div>
              <ul className="mt-3.5 flex flex-col gap-1.5 border-y border-[#EFEDE9] py-3 text-sm">
                {selected.items.map((i) => (
                  <li key={i.id} className="flex justify-between gap-2"><span>{i.product_name} · {i.colour} {i.size}</span><span>×{i.quantity}</span></li>
                ))}
              </ul>
              <div className="mt-3 flex flex-col gap-1 text-sm">
                <div className="flex justify-between"><span>Subtotal</span><span>{naira(selected.subtotal)}</span></div>
                {Number(selected.discount_amount) > 0 && <div className="flex justify-between text-ok"><span>Discount {selected.discount_code}</span><span>−{naira(selected.discount_amount)}</span></div>}
                <div className="flex justify-between"><span>Delivery ({selected.delivery_method})</span><span>{Number(selected.shipping_fee) ? naira(selected.shipping_fee) : 'Free'}</span></div>
                <div className="flex justify-between font-bold"><span>Total</span><span>{naira(selected.total)}</span></div>
              </div>

              <div className="kicker mb-2.5 mt-6">Update delivery status</div>
              <div className="flex flex-col gap-1.5">
                {STAGES.map((s, i) => {
                  const cur = STAGES.indexOf(draft.status)
                  const on = draft.status === s
                  const done = cur > i
                  return (
                    <button
                      type="button"
                      key={s}
                      aria-pressed={on}
                      onClick={() => setDraft((d) => ({ ...d, status: s }))}
                      className={`flex min-h-11 items-center gap-3 rounded-2xl border px-3.5 text-left text-sm transition-colors ${on ? 'border-ink bg-ink font-semibold text-cream' : 'border-line bg-white'} ${!on && !done ? 'text-muted' : ''}`}
                    >
                      <span className={`h-3 w-3 rounded-full ${on ? 'bg-white' : done ? 'bg-ink' : 'border-2 border-field'}`} />
                      {STAGE_LABEL[s]}
                      {done && <span className="ml-auto text-xs text-muted">Done</span>}
                    </button>
                  )
                })}
                <button type="button" onClick={() => setDraft((d) => ({ ...d, status: 'cancelled' }))} className={`mt-1 min-h-10 rounded-2xl border text-[13px] ${draft.status === 'cancelled' ? 'border-accent bg-accent text-cream' : 'border-line text-accent'}`}>
                  Cancel order
                </button>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <label className="label">Courier<input className="a-field" value={draft.courier} onChange={(e) => setDraft((d) => ({ ...d, courier: e.target.value }))} /></label>
                <label className="label">Tracking no.<input className="a-field" value={draft.tracking_number} onChange={(e) => setDraft((d) => ({ ...d, tracking_number: e.target.value }))} /></label>
              </div>
              {msg && <p className={`mt-3 text-sm font-semibold ${msg.ok ? 'text-ok' : 'text-accent'}`} role="status">{msg.text}</p>}
              <button onClick={lock(save)} disabled={saving} className="a-btn mt-4 h-12 w-full">{saving ? 'Saving…' : 'Save status'}</button>
            </>
          )}
        </aside>
      </div>
    </>
  )
}
