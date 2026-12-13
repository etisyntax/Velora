import { useEffect, useState } from 'react'
import useLock from '../lib/useLock'
import { supabase } from '../lib/supabase'
import { naira } from '../lib/store'
import { day } from '../lib/orders'
import { PageHead } from './AdminLayout'

const EMPTY = { code: '', type: 'percent', value: '', min_order: '', usage_limit: '', starts_at: '', expires_at: '', once_per_customer: false, first_order_only: false }

function status(d) {
  const now = new Date()
  if (!d.is_active) return ['Paused', 'bg-[#F1EFEB] text-[#4A453F]']
  if (d.expires_at && new Date(d.expires_at) <= now) return ['Expired', 'bg-paper text-muted']
  if (d.usage_limit && d.used_count >= d.usage_limit) return ['Used up', 'bg-paper text-muted']
  if (d.starts_at && new Date(d.starts_at) > now) return ['Scheduled', 'bg-[#FFF1D6] text-[#7A4B00]']
  return ['Active', 'bg-[#E5F0E7] text-ok']
}

export default function Discounts() {
  const [codes, setCodes] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [msg, setMsg] = useState(null)
  const [saving, setSaving] = useState(false)
  const lock = useLock()

  const load = () =>
    supabase.from('discount_codes').select('*').order('created_at', { ascending: false }).then(({ data }) => setCodes(data || []))
  useEffect(() => { load() }, [])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  const num = (v) => (v === '' ? null : Number(String(v).replace(/[^0-9.]/g, '')))

  async function create(e) {
    e.preventDefault()
    setSaving(true)
    setMsg(null)
    const { error } = await supabase.from('discount_codes').insert({
      code: form.code.trim().toUpperCase(),
      type: form.type,
      value: form.type === 'free_shipping' ? 0 : num(form.value) || 0,
      min_order: num(form.min_order) || 0,
      usage_limit: num(form.usage_limit),
      starts_at: form.starts_at ? new Date(form.starts_at).toISOString() : null,
      expires_at: form.expires_at ? new Date(form.expires_at + 'T23:59:59').toISOString() : null,
      once_per_customer: form.once_per_customer,
      first_order_only: form.first_order_only,
    })
    setSaving(false)
    if (error) return setMsg({ ok: false, text: error.message.includes('duplicate') ? 'That code already exists.' : error.message })
    setForm(EMPTY)
    setMsg({ ok: true, text: 'Code created.' })
    load()
  }

  async function toggle(d) {
    await supabase.from('discount_codes').update({ is_active: !d.is_active }).eq('id', d.id)
    load()
  }

  async function remove(d) {
    if (!window.confirm(`Delete code ${d.code}?`)) return
    await supabase.from('discount_codes').delete().eq('id', d.id)
    load()
  }

  const label = (d) => (d.type === 'percent' ? `${Number(d.value)}%` : d.type === 'fixed' ? naira(d.value) : 'Free delivery')

  return (
    <>
      <PageHead title="Discounts" sub="Promo codes customers enter in their bag" />
      <div className="mt-6 flex flex-wrap items-start gap-4">
        <div className="a-card min-w-0 flex-[999_1_520px] overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="a-table min-w-[720px]">
              <thead>
                <tr>
                  <th scope="col" style={{ width: '18%' }}>Code</th>
                  <th scope="col" style={{ width: '13%' }}>Discount</th>
                  <th scope="col" style={{ width: '13%' }}>Min order</th>
                  <th scope="col" style={{ width: '14%' }}>Used</th>
                  <th scope="col" style={{ width: '14%' }}>Expires</th>
                  <th scope="col" style={{ width: '12%' }}>Status</th>
                  <th scope="col" style={{ width: '16%' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {(codes || []).map((d) => {
                  const [s, cls] = status(d)
                  return (
                    <tr key={d.id}>
                      <th scope="row" className="font-display font-bold tracking-[0.08em]">{d.code}</th>
                      <td>{label(d)}</td>
                      <td>{Number(d.min_order) ? naira(d.min_order) : 'None'}</td>
                      <td>
                        {d.used_count} / {d.usage_limit ?? '∞'}
                        {d.first_order_only && <div className="text-xs text-muted">First order only</div>}
                      </td>
                      <td>{d.expires_at ? day(d.expires_at) : 'Never'}</td>
                      <td><span className={`chip ${cls}`}>{s}</span></td>
                      <td className="whitespace-nowrap">
                        <button onClick={() => toggle(d)} className="p-1.5 text-[13px] font-semibold underline">{d.is_active ? 'Pause' : 'Resume'}</button>
                        <button onClick={() => remove(d)} className="p-1.5 text-[13px] font-semibold text-accent underline">Delete</button>
                      </td>
                    </tr>
                  )
                })}
                {codes?.length === 0 && <tr><td colSpan={7} className="py-10 text-center text-muted">No codes yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <form onSubmit={lock(create)} className="a-card flex flex-1 basis-80 flex-col gap-3.5">
          <h2 className="font-bold">Create a code</h2>
          <label className="label">Code<input className="a-field font-display font-bold uppercase tracking-[0.08em]" required value={form.code} onChange={set('code')} placeholder="SUMMER15" /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="label">Type
              <select className="a-field" value={form.type} onChange={set('type')}>
                <option value="percent">Percentage</option><option value="fixed">Fixed amount</option><option value="free_shipping">Free delivery</option>
              </select>
            </label>
            <label className="label">{form.type === 'percent' ? 'Percent off' : 'Amount (₦)'}<input className="a-field" inputMode="numeric" required={form.type !== 'free_shipping'} disabled={form.type === 'free_shipping'} value={form.value} onChange={set('value')} /></label>
          </div>
          <label className="label">Minimum order (₦)<input className="a-field" inputMode="numeric" value={form.min_order} onChange={set('min_order')} placeholder="None" /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="label">Starts<input className="a-field" type="date" value={form.starts_at} onChange={set('starts_at')} /></label>
            <label className="label">Expires<input className="a-field" type="date" value={form.expires_at} onChange={set('expires_at')} /></label>
          </div>
          <label className="label">Usage limit<input className="a-field" inputMode="numeric" value={form.usage_limit} onChange={set('usage_limit')} placeholder="Unlimited" /></label>
          <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" checked={form.once_per_customer} onChange={set('once_per_customer')} /> One use per customer</label>
          <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" checked={form.first_order_only} onChange={set('first_order_only')} /> First order only</label>
          {msg && <p className={`text-sm font-semibold ${msg.ok ? 'text-ok' : 'text-accent'}`} role="status">{msg.text}</p>}
          <button className="a-btn h-12" disabled={saving}>{saving ? 'Creating…' : 'Create code'}</button>
        </form>
      </div>
    </>
  )
}
