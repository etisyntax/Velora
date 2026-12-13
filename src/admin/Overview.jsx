import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Icon from '../components/Icon'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { naira } from '../lib/store'
import { CHIP, STAGE_LABEL } from '../lib/orders'

const DAY = 86400000
const PERIODS = [
  { id: 1, label: 'Today' },
  { id: 7, label: '7 days' },
  { id: 30, label: '30 days' },
]

const compact = (v) => (v >= 1e6 ? `₦${(v / 1e6).toFixed(2)}M` : v >= 1000 ? `₦${Math.round(v / 1000)}k` : naira(v))
// Running total, so sparklines read as a smooth trend rather than daily spikes
const cumulative = (vals) => { let t = 0; return vals.map((v) => ({ v: (t += v) })) }
const pct = (now, before) => (before ? Math.round(((now - before) / before) * 100) : null)

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

function Delta({ value, dark }) {
  if (value === null || value === undefined) return <span className={`text-xs ${dark ? 'text-cream/60' : 'text-muted'}`}>No earlier data</span>
  const up = value >= 0
  return (
    <span className={`chip ${dark ? 'bg-cream/15 text-cream' : up ? 'bg-[#E3EFE6] text-ok' : 'bg-[#F6E2DE] text-danger'}`}>
      {up ? '↑' : '↓'} {Math.abs(value)}%
    </span>
  )
}

function Spark({ data, color }) {
  return (
    <div className="h-9 w-24">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}><Line type="monotone" dataKey="v" stroke={color} strokeWidth={2} dot={false} isAnimationActive={false} /></LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export default function Overview() {
  const { profile } = useAuth()
  const [orders, setOrders] = useState(null)
  const [variants, setVariants] = useState([])
  const [period, setPeriod] = useState(30)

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
      .select('id, colour, size, stock, product:products(id, name, low_stock_threshold, status, images:product_images(url, sort_order))')
      .order('stock')
      .then(({ data }) => setVariants(data || []))
  }, [])

  const s = useMemo(() => {
    if (!orders) return null
    const now = Date.now()
    const span = period * DAY
    const start = period === 1 ? new Date().setHours(0, 0, 0, 0) : now - span
    const cur = orders.filter((o) => new Date(o.created_at) >= start)
    const prev = orders.filter((o) => {
      const t = new Date(o.created_at).getTime()
      return t < start && t >= start - (period === 1 ? DAY : span)
    })
    const sum = (l) => l.reduce((n, o) => n + Number(o.total), 0)
    const revenue = sum(cur)
    const prevRevenue = sum(prev)

    // Daily revenue for the chart and sparklines
    const days = Math.max(period, 7)
    const series = Array.from({ length: days }, (_, i) => {
      const d0 = new Date(now - (days - 1 - i) * DAY)
      d0.setHours(0, 0, 0, 0)
      const d1 = d0.getTime() + DAY
      const list = orders.filter((o) => {
        const t = new Date(o.created_at).getTime()
        return t >= d0 && t < d1
      })
      return { day: d0.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' }), v: sum(list), n: list.length }
    })

    const sold = new Map()
    for (const o of cur) for (const it of o.items || []) sold.set(it.product_name, (sold.get(it.product_name) || 0) + it.quantity)
    const top = [...sold.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4)

    return {
      revenue,
      revenueDelta: pct(revenue, prevRevenue),
      count: cur.length,
      countDelta: pct(cur.length, prev.length),
      aov: cur.length ? revenue / cur.length : 0,
      aovDelta: pct(cur.length ? revenue / cur.length : 0, prev.length ? prevRevenue / prev.length : 0),
      series,
      top,
      topMax: top[0]?.[1] || 1,
      action: orders.filter((o) => ['processing', 'confirmed'].includes(o.status)).slice(0, 4),
    }
  }, [orders, period])

  const low = variants.filter((v) => v.product?.status === 'active' && v.stock > 0 && v.stock <= (v.product?.low_stock_threshold ?? 3))
  const soldOut = variants.filter((v) => v.product?.status === 'active' && v.stock === 0).length
  const first = (profile?.full_name || '').split(' ')[0]

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4 pt-2">
        <div>
          <div className="text-sm text-muted">{new Date().toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <h1 className="mt-1 font-display text-[30px] font-extrabold leading-tight tracking-[-0.02em] md:text-[40px]">{greeting()}{first ? `, ${first}` : ''}</h1>
        </div>
        <div className="flex rounded-full bg-cream p-1" role="tablist" aria-label="Period">
          {PERIODS.map((p) => (
            <button key={p.id} role="tab" aria-selected={period === p.id} onClick={() => setPeriod(p.id)} className={`tab ${period === p.id ? 'bg-ink font-semibold text-cream' : 'text-muted hover:text-ink'}`}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI cards: a sideways row on phones, a grid on larger screens */}
      <div className="no-scrollbar -mx-4 mt-6 flex gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-2 md:px-0 xl:grid-cols-4">
        <div className="w-[78%] flex-none rounded-3xl bg-accent p-5 text-cream md:w-auto">
          <div className="kicker text-cream/70">Revenue</div>
          <div className="num mt-3 text-[30px] leading-none">{s ? compact(s.revenue) : '…'}</div>
          <div className="mt-4 flex items-end justify-between"><Delta value={s?.revenueDelta} dark />{s && <Spark data={cumulative(s.series.map((d) => d.v))} color="#E9D3B0" />}</div>
        </div>
        <div className="w-[62%] flex-none rounded-3xl bg-cream p-5 md:w-auto">
          <div className="kicker text-muted">Orders</div>
          <div className="num mt-3 text-[30px] leading-none">{s ? s.count : '…'}</div>
          <div className="mt-4 flex items-end justify-between"><Delta value={s?.countDelta} />{s && <Spark data={cumulative(s.series.map((d) => d.n))} color="#141110" />}</div>
        </div>
        <div className="w-[62%] flex-none rounded-3xl bg-cream p-5 md:w-auto">
          <div className="kicker text-muted">Average order</div>
          <div className="num mt-3 text-[30px] leading-none">{s ? compact(s.aov) : '…'}</div>
          <div className="mt-4"><Delta value={s?.aovDelta} /></div>
        </div>
        <Link to="/admin/products" className="group w-[62%] flex-none rounded-3xl bg-ink p-5 text-cream md:w-auto">
          <div className="kicker text-[#8C8278]">Stock alerts</div>
          <div className="num mt-3 text-[30px] leading-none text-brass">{low.length}</div>
          <div className="mt-4 flex items-center justify-between text-xs text-[#B8AEA2]">
            <span>{low.length === 1 ? 'variant' : 'variants'} running low · {soldOut} sold out</span>
            <Icon name="arrow" size={15} className="transition-transform group-hover:translate-x-1" />
          </div>
        </Link>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[1fr_340px]">
        <section className="min-w-0 rounded-3xl bg-espresso p-5 text-cream md:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="kicker text-[#8C8278]">Revenue by day</span>
            <span className="num text-lg">{s ? naira(s.series.reduce((n, d) => n + d.v, 0)) : '…'}</span>
          </div>
          <div className="mt-5 h-56 md:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={s?.series || []} margin={{ top: 6, right: 4, left: -8, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#3A302A" />
                <XAxis dataKey="day" tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} tick={{ fontSize: 11, fill: '#8C8278' }} />
                <YAxis tickLine={false} axisLine={false} width={48} tick={{ fontSize: 11, fill: '#8C8278' }} tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : v)} />
                <Tooltip cursor={{ fill: 'rgba(250,247,242,0.06)' }} formatter={(v) => [naira(v), 'Revenue']} contentStyle={{ background: '#FAF7F2', border: 0, borderRadius: 14, fontSize: 13, color: '#141110' }} />
                <Bar dataKey="v" fill="#C9A46A" radius={[6, 6, 6, 6]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="rounded-3xl bg-cream p-5 md:p-6">
          <div className="kicker mb-5 text-muted">Top sellers</div>
          {s?.top.length ? (
            <ol className="flex flex-col gap-4">
              {s.top.map(([name, qty]) => (
                <li key={name} className="text-sm">
                  <div className="flex justify-between gap-2"><span className="truncate font-medium">{name}</span><span className="num">{qty}</span></div>
                  <div className="mt-2 h-1.5 rounded-full bg-paper"><div className="h-1.5 rounded-full bg-ink" style={{ width: `${(qty / s.topMax) * 100}%` }} /></div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted">Best sellers show here once orders come in.</p>
          )}
        </section>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[1fr_340px]">
        <section className="rounded-3xl bg-cream p-5 md:p-6">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="font-display text-xl font-extrabold">Needs action</h2>
            <Link to="/admin/orders" className="flex items-center gap-1 text-sm font-medium">All orders<Icon name="arrow" size={14} /></Link>
          </div>
          {s?.action.length ? (
            <div className="flex flex-col gap-2">
              {s.action.map((o) => (
                <Link key={o.id} to="/admin/orders" className="flex items-center gap-3 rounded-2xl bg-paper p-3 transition-colors hover:bg-stone">
                  <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-cream text-[13px] font-bold">
                    {o.shipping_name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-[15px] font-semibold">{o.shipping_name}</b>
                    <span className="num text-xs text-muted">{o.order_number} · {o.items.reduce((n, i) => n + i.quantity, 0)} {o.items.reduce((n, i) => n + i.quantity, 0) === 1 ? 'item' : 'items'}</span>
                  </span>
                  <span className="text-right">
                    <span className="num block text-sm">{naira(o.total)}</span>
                    <span className={`chip mt-1 ${CHIP[o.status]}`}>{STAGE_LABEL[o.status]}</span>
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">{orders ? 'You are all caught up. New paid orders land here.' : 'Loading…'}</p>
          )}
        </section>
        <section className="rounded-3xl bg-cream p-5 md:p-6">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="font-display text-xl font-extrabold">Running low</h2>
            {low.length > 0 && <span className="chip bg-[#F6E2DE] text-danger">{low.length}</span>}
          </div>
          {low.length === 0 ? (
            <p className="text-sm text-muted">Everything is well stocked.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {low.slice(0, 5).map((v) => {
                const img = [...(v.product?.images || [])].sort((a, b) => a.sort_order - b.sort_order)[0]?.url
                return (
                  <li key={v.id} className="flex items-center gap-3">
                    <span className="h-12 w-10 flex-none overflow-hidden rounded-xl bg-stone">{img && <img src={img} alt="" className="h-full w-full object-cover" />}</span>
                    <span className="min-w-0 flex-1 text-sm">
                      <b className="block truncate font-medium">{v.product?.name}</b>
                      <span className="text-[13px] text-muted">{v.colour} · {v.size} · <b className="font-semibold text-danger">{v.stock} left</b></span>
                    </span>
                    <Link to={`/admin/products/${v.product?.id}`} className="flex h-9 items-center rounded-full bg-ink px-3.5 text-xs font-semibold text-cream hover:bg-accent">Restock</Link>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}
