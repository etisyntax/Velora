import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { naira } from '../lib/store'
import { day } from '../lib/orders'
import { PageHead } from './AdminLayout'

export default function Customers() {
  const [people, setPeople] = useState(null)
  const [orders, setOrders] = useState([])
  const [q, setQ] = useState('')

  useEffect(() => {
    supabase.from('profiles').select('id, full_name, email, phone, role, created_at').order('created_at', { ascending: false }).then(({ data }) => setPeople(data || []))
    supabase.from('orders').select('user_id, total, created_at, shipping_city').eq('payment_status', 'paid').then(({ data }) => setOrders(data || []))
  }, [])

  const rows = useMemo(() => {
    const stats = new Map()
    for (const o of orders) {
      const s = stats.get(o.user_id) || { count: 0, spent: 0, last: null, city: null }
      s.count += 1
      s.spent += Number(o.total)
      if (!s.last || o.created_at > s.last) { s.last = o.created_at; s.city = o.shipping_city }
      stats.set(o.user_id, s)
    }
    const term = q.trim().toLowerCase()
    return (people || [])
      .filter((p) => !term || (p.full_name || '').toLowerCase().includes(term) || (p.email || '').toLowerCase().includes(term))
      .map((p) => ({ ...p, ...(stats.get(p.id) || { count: 0, spent: 0, last: null, city: null }) }))
  }, [people, orders, q])

  const monthAgo = Date.now() - 30 * 86400000
  const newThisMonth = (people || []).filter((p) => new Date(p.created_at) > monthAgo).length
  const buyers = rows.filter((r) => r.count > 0).length
  const repeat = rows.filter((r) => r.count > 1).length
  const initials = (n) => (n || '?').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()

  return (
    <>
      <PageHead title="Customers" sub={people ? `${people.length} registered` : 'Loading'}>
        <label htmlFor="cq" className="sr-only">Search customers</label>
        <input id="cq" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or email" className="a-field w-64" />
      </PageHead>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="a-card"><div className="kicker text-muted">New this month</div><div className="mt-2 text-[28px] font-bold">{newThisMonth}</div></div>
        <div className="a-card"><div className="kicker text-muted">Have ordered</div><div className="mt-2 text-[28px] font-bold">{buyers}</div></div>
        <div className="a-card"><div className="kicker text-muted">Returning customers</div><div className="mt-2 text-[28px] font-bold">{buyers ? Math.round((repeat / buyers) * 100) : 0}%</div></div>
      </div>

      <div className="a-card mt-4 overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="a-table min-w-[760px]">
            <thead>
              <tr>
                <th scope="col" style={{ width: '32%' }}>Customer</th>
                <th scope="col" style={{ width: '14%' }}>City</th>
                <th scope="col" style={{ width: '10%' }}>Orders</th>
                <th scope="col" style={{ width: '16%' }}>Total spent</th>
                <th scope="col" style={{ width: '14%' }}>Last order</th>
                <th scope="col" style={{ width: '14%' }}>Joined</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <th scope="row" className="font-normal">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-paper text-[13px] font-bold">{initials(p.full_name)}</span>
                      <span>
                        <b>{p.full_name || 'No name'}</b>
                        {p.role === 'admin' && <span className="chip ml-2 bg-ink text-white">Admin</span>}
                        <br /><span className="text-[13px] text-muted">{p.email || 'Email not stored'}</span>
                      </span>
                    </div>
                  </th>
                  <td>{p.city || 'None yet'}</td>
                  <td>{p.count}</td>
                  <td>{naira(p.spent)}</td>
                  <td>{p.last ? day(p.last) : 'None'}</td>
                  <td>{day(p.created_at)}</td>
                </tr>
              ))}
              {people && rows.length === 0 && <tr><td colSpan={6} className="py-10 text-center text-muted">No customers found.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
