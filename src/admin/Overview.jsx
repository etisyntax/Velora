import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { supabase } from '../lib/supabase'
import { naira } from '../lib/store'
import { CHIP, STAGE_LABEL, day } from '../lib/orders'
import { PageHead } from './AdminLayout'

const DAY = 86400000

function change(now, before) {
  if (!before) return null
  return Math.round(((now - before) / before) * 100)
}

function Kpi({ label, value, delta, children }) {
  return (
    <div className="a-card">
      <div className="kicker text-muted">{label}</div>
      <div className="mt-2.5 text-[28px] font-bold">{value}</div>
      {delta !== undefined && delta !== null && (
        <div className={`mt-1.5 text-[13px] font-semibold ${delta >= 0 ? 'text-ok' : 'text-accent'}`}>
          {delta >= 0 ? '↑' : '↓'} {Math.abs(delta)}% vs previous 30 days
        </div>
      )}
      {children}
    </div>
  )
}

export default function Overview() {
  const [orders, setOrders] = useState(null)
  const [variants, setVariants] = useState([])

  useEffect(() => {
    const since = new Date(Date.now() - 60 * DAY).toISOString()
    supabase
      .from('orders')
      .select('id, order_number, shipping_name, total, status, created_at, items:order_items(product_name, quantity)')
      .eq('payment_status', 'paid')
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .then(({ data }) => setOrders(data || []))
    supabase
      .from('product_variants')
      .select('id, colour, size, stock, product:products(name, low_stock_threshold, status)')
      .order('stock')
      .then(({ data }) => setVariants(data || []))
  }, [])

  const stats = useMemo(() => {
    if (!orders) return null
    const now = Date.now()
    const cur = orders.filter((o) => now - new Date(o.created_at) < 30 * DAY)
    const prev = orders.filter((o) => now - new Date(o.created_at) >= 30 * DAY)
    const sum = (list) => list.reduce((n, o) => n + Number(o.total), 0)
    const revenue = sum(cur)
    const prevRevenue = sum(prev)

    // Revenue for each of the last 6 weeks
    const weeks = Array.from({ length: 6 }, (_, i) => {
      const end = now - (5 - i) * 7 * DAY
      const start = end - 7 * DAY
      const total = orders
        .filter((o) => {
          const t = new Date(o.created_at).getTime()
          return t >= start && t < end
        })
        .reduce((n, o) => n + Number(o.total), 0)
      return { week: new Date(start).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' }), total }
    })

    const sold = new Map()
    for (const o of cur) for (const it of o.items || []) sold.set(it.product_name, (sold.get(it.product_name) || 0) + it.quantity)
    const top = [...sold.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)

    return {
      revenue,
      revenueDelta: change(revenue, prevRevenue),
      count: cur.length,
      countDelta: change(cur.length, prev.length),
      aov: cur.length ? revenue / cur.length : 0,
      aovDelta: change(cur.length ? revenue / cur.length : 0, prev.length ? prevRevenue / prev.length : 0),
      weeks,
      top,
    }
  }, [orders])

  const low = variants.filter(
    (v) => v.product?.status === 'active' && v.stock > 0 && v.stock <= (v.product?.low_stock_threshold ?? 3)
  )

  return (
    <>
      <PageHead title="Overview" sub={new Date().toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} />

      <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Revenue, 30 days" value={stats ? naira(stats.revenue) : '…'} delta={stats?.revenueDelta} />
        <Kpi label="Orders, 30 days" value={stats ? stats.count : '…'} delta={stats?.countDelta} />
        <Kpi label="Average order" value={stats ? naira(stats.aov) : '…'} delta={stats?.aovDelta} />
        <Kpi label="Low stock variants" value={low.length}>
          <Link to="/admin/products" className="mt-1.5 inline-block text-[13px] font-semibold underline">Review stock</Link>
        </Kpi>
      </div>

      <div className="mt-4 flex flex-wrap gap-4">
        <div className="a-card min-w-0 flex-[999_1_480px]">
          <div className="kicker text-muted">Revenue by week</div>
          <div className="mt-5 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.weeks || []} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#EFEDE9" />
                <XAxis dataKey="week" tickLine={false} axisLine={{ stroke: '#111' }} tick={{ fontSize: 11, fill: '#6B655D' }} />
                <YAxis tickLine={false} axisLine={false} width={56} tick={{ fontSize: 11, fill: '#6B655D' }} tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : v)} />
                <Tooltip cursor={{ fill: '#F3F1EE' }} formatter={(v) => [naira(v), 'Revenue']} contentStyle={{ border: '1px solid #E2DED8', borderRadius: 0, fontSize: 13 }} />
                <Bar dataKey="total" fill="#111111" maxBarSize={56} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="a-card flex-1 basis-72">
          <div className="kicker mb-4 text-muted">Top sellers, 30 days</div>
          {stats?.top.length ? (
            <ol className="flex flex-col gap-3.5 text-sm">
              {stats.top.map(([name, qty]) => (
                <li key={name} className="flex justify-between gap-2"><span>{name}</span><b>{qty} sold</b></li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted">Sales will show here once orders come in.</p>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-4">
        <div className="a-card min-w-0 flex-[999_1_520px] p-0">
          <div className="flex justify-between px-6 pb-2 pt-6">
            <div className="kicker text-muted">Recent orders</div>
            <Link to="/admin/orders" className="text-[13px] font-semibold underline">All orders</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="a-table min-w-[520px]">
              <thead><tr><th scope="col" style={{ width: '24%' }}>Order</th><th scope="col" style={{ width: '30%' }}>Customer</th><th scope="col" style={{ width: '20%' }}>Total</th><th scope="col" style={{ width: '26%' }}>Status</th></tr></thead>
              <tbody>
                {(orders || []).slice(0, 6).map((o) => (
                  <tr key={o.id}>
                    <th scope="row" className="font-semibold">{o.order_number}<div className="text-xs font-normal text-muted">{day(o.created_at)}</div></th>
                    <td>{o.shipping_name}</td>
                    <td>{naira(o.total)}</td>
                    <td><span className={`chip ${CHIP[o.status]}`}>{STAGE_LABEL[o.status]}</span></td>
                  </tr>
                ))}
                {orders?.length === 0 && (
                  <tr><td colSpan={4} className="text-muted">No paid orders yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        <div className="a-card flex-1 basis-72">
          <div className="kicker mb-4 text-muted">Low stock</div>
          {low.length === 0 ? (
            <p className="text-sm text-muted">Everything is well stocked.</p>
          ) : (
            <ul className="flex flex-col gap-3.5 text-sm">
              {low.slice(0, 6).map((v) => (
                <li key={v.id} className="flex justify-between gap-2">
                  <span>{v.product?.name}<br /><span className="text-[13px] text-muted">{v.colour} · {v.size}</span></span>
                  <b className="text-accent">{v.stock} left</b>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  )
}
