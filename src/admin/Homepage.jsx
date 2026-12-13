import { useEffect, useState } from 'react'
import useLock from '../lib/useLock'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { day } from '../lib/orders'
import { PageHead } from './AdminLayout'

const EMPTY = { id: null, kicker: '', headline: '', subtext: '', button_text: 'Shop now', button_link: '/shop', image_url: '', is_published: false, starts_at: '', ends_at: '', sort_order: 0 }

function bannerState(b) {
  const now = new Date()
  if (!b.is_published) return ['Draft', 'bg-[#F1EFEB] text-[#4A453F]']
  if (b.ends_at && new Date(b.ends_at) <= now) return ['Ended', 'bg-paper text-muted']
  if (b.starts_at && new Date(b.starts_at) > now) return ['Scheduled', 'bg-[#FFF1D6] text-[#7A4B00]']
  return ['Live', 'bg-[#E5F0E7] text-ok']
}

const toDate = (v) => (v ? v.slice(0, 10) : '')

export default function Homepage() {
  const [banners, setBanners] = useState([])
  const [edit, setEdit] = useState(null)
  const [promo, setPromo] = useState({ enabled: true, message: '', code: '' })
  const [codes, setCodes] = useState([])
  const [products, setProducts] = useState([])
  const [msg, setMsg] = useState(null)
  const [uploading, setUploading] = useState(false)
  const lock = useLock()

  const loadBanners = () => supabase.from('banners').select('*').order('sort_order').order('created_at').then(({ data }) => setBanners(data || []))
  const loadProducts = () => supabase.from('products').select('id, name, is_featured, is_new, status').eq('status', 'active').order('name').then(({ data }) => setProducts(data || []))

  useEffect(() => {
    loadBanners()
    loadProducts()
    supabase.from('site_settings').select('value').eq('key', 'promo_strip').maybeSingle().then(({ data }) => data && setPromo(data.value))
    supabase.from('discount_codes').select('code').eq('is_active', true).then(({ data }) => setCodes(data || []))
  }, [])

  async function upload(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    const path = `banners/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.]+/g, '-')}`
    const { error } = await supabase.storage.from('store-images').upload(path, file, { cacheControl: '31536000' })
    setUploading(false)
    if (error) return setMsg({ ok: false, text: `Upload failed: ${error.message}` })
    const { data } = supabase.storage.from('store-images').getPublicUrl(path)
    setEdit((b) => ({ ...b, image_url: data.publicUrl }))
  }

  async function saveBanner(e) {
    e.preventDefault()
    const row = {
      kicker: edit.kicker || null,
      headline: edit.headline,
      subtext: edit.subtext || null,
      button_text: edit.button_text || null,
      button_link: edit.button_link || null,
      image_url: edit.image_url || null,
      is_published: edit.is_published,
      starts_at: edit.starts_at ? new Date(edit.starts_at).toISOString() : null,
      ends_at: edit.ends_at ? new Date(edit.ends_at + 'T23:59:59').toISOString() : null,
      sort_order: Number(edit.sort_order) || 0,
    }
    const { error } = edit.id
      ? await supabase.from('banners').update(row).eq('id', edit.id)
      : await supabase.from('banners').insert(row)
    if (error) return setMsg({ ok: false, text: error.message })
    setMsg({ ok: true, text: 'Banner saved. The homepage shows the first live banner.' })
    setEdit(null)
    loadBanners()
  }

  async function deleteBanner(b) {
    if (!window.confirm(`Delete the "${b.headline}" banner?`)) return
    await supabase.from('banners').delete().eq('id', b.id)
    loadBanners()
  }

  async function savePromo() {
    const { error } = await supabase.from('site_settings').upsert({ key: 'promo_strip', value: promo, updated_at: new Date().toISOString() })
    setMsg(error ? { ok: false, text: error.message } : { ok: true, text: 'Promo strip saved.' })
  }

  async function toggleFeatured(p) {
    setProducts((ps) => ps.map((x) => (x.id === p.id ? { ...x, is_featured: !x.is_featured } : x)))
    await supabase.from('products').update({ is_featured: !p.is_featured }).eq('id', p.id)
  }

  const setE = (k) => (e) => setEdit((b) => ({ ...b, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  return (
    <>
      <PageHead title="Homepage" sub="Banners, promo strip and featured products">
        <Link to="/" target="_blank" className="a-btn-ghost">Preview homepage</Link>
      </PageHead>
      {msg && <p className={`mt-4 text-sm font-semibold ${msg.ok ? 'text-ok' : 'text-accent'}`} role="status">{msg.text}</p>}

      <div className="mt-6 flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-4">
          {edit ? (
            <form onSubmit={lock(saveBanner)} className="a-card">
              <div className="mb-4 flex justify-between gap-2">
                <h2 className="font-bold">{edit.id ? 'Edit banner' : 'New banner'}</h2>
                <button type="button" onClick={() => setEdit(null)} className="text-sm underline">Cancel</button>
              </div>
              <div className="relative aspect-[21/9] overflow-hidden rounded-2xl bg-espresso">
                {edit.image_url && <img src={edit.image_url} alt="" className="h-full w-full object-cover" />}
                <label className="absolute inset-0 flex cursor-pointer items-center justify-center text-[13px] uppercase tracking-[0.1em] text-[#BDB7AE] hover:bg-black/20">
                  {uploading ? 'Uploading…' : edit.image_url ? '' : 'Upload campaign image, 2400 × 1030'}
                  <input type="file" accept="image/*" className="sr-only" onChange={upload} />
                </label>
                {edit.image_url && (
                  <label className="absolute bottom-3 right-3 cursor-pointer rounded-full bg-cream px-3 py-2 text-xs font-semibold">
                    Replace image<input type="file" accept="image/*" className="sr-only" onChange={upload} />
                  </label>
                )}
              </div>
              <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
                <label className="label">Small heading<input className="a-field" value={edit.kicker || ''} onChange={setE('kicker')} placeholder="The Winter 26 collection" /></label>
                <label className="label">Headline<input className="a-field" required value={edit.headline} onChange={setE('headline')} placeholder="Quiet Hours" /></label>
                <label className="label sm:col-span-2">Supporting text<input className="a-field" value={edit.subtext || ''} onChange={setE('subtext')} /></label>
                <label className="label">Button text<input className="a-field" value={edit.button_text || ''} onChange={setE('button_text')} /></label>
                <label className="label">Button link<input className="a-field" value={edit.button_link || ''} onChange={setE('button_link')} placeholder="/shop?new=1" /></label>
                <label className="label">Show from<input className="a-field" type="date" value={toDate(edit.starts_at)} onChange={setE('starts_at')} /></label>
                <label className="label">Show until<input className="a-field" type="date" value={toDate(edit.ends_at)} onChange={setE('ends_at')} /></label>
              </div>
              <label className="mt-4 flex items-center gap-2.5 text-sm"><input type="checkbox" checked={edit.is_published} onChange={setE('is_published')} /> Published</label>
              <button className="a-btn mt-5 h-12">Save banner</button>
            </form>
          ) : (
            <section className="a-card">
              <div className="mb-2 flex justify-between gap-2">
                <h2 className="font-bold">Banners</h2>
                <button onClick={() => setEdit(EMPTY)} className="a-btn-ghost h-10">+ New banner</button>
              </div>
              {banners.length === 0 && <p className="py-4 text-sm text-muted">No banners yet. The homepage shows the default Quiet Hours campaign until you publish one.</p>}
              {banners.map((b) => {
                const [s, cls] = bannerState(b)
                return (
                  <div key={b.id} className="flex flex-wrap items-center gap-4 border-b border-[#EFEDE9] py-3 last:border-0">
                    <div className="h-11 w-24 flex-none overflow-hidden rounded-xl bg-espresso">{b.image_url && <img src={b.image_url} alt="" className="h-full w-full object-cover" />}</div>
                    <div className="flex-1 basis-40 text-sm">
                      <b>{b.headline}</b>
                      <div className="text-[13px] text-muted">{b.starts_at ? day(b.starts_at) : 'Any time'} to {b.ends_at ? day(b.ends_at) : 'no end'}</div>
                    </div>
                    <span className={`chip ${cls}`}>{s}</span>
                    <button onClick={() => setEdit({ ...b, starts_at: toDate(b.starts_at), ends_at: toDate(b.ends_at) })} className="p-1.5 text-[13px] font-semibold underline">Edit</button>
                    <button onClick={() => deleteBanner(b)} className="p-1.5 text-[13px] font-semibold text-accent underline">Delete</button>
                  </div>
                )
              })}
            </section>
          )}
        </div>

        <div className="flex flex-1 basis-80 flex-col gap-4">
          <section className="a-card">
            <h2 className="mb-2 font-bold">Promo strip</h2>
            <label className="flex min-h-11 items-center justify-between text-sm">Show promo strip<input type="checkbox" className="h-5 w-5" checked={!!promo.enabled} onChange={(e) => setPromo((p) => ({ ...p, enabled: e.target.checked }))} /></label>
            <label className="label mt-1.5">Message<input className="a-field" value={promo.message || ''} onChange={(e) => setPromo((p) => ({ ...p, message: e.target.value }))} /></label>
            <label className="label mt-3.5">Linked code
              <select className="a-field" value={promo.code || ''} onChange={(e) => setPromo((p) => ({ ...p, code: e.target.value }))}>
                <option value="">No code</option>
                {codes.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
              </select>
            </label>
            <button onClick={lock(savePromo)} className="a-btn mt-4 w-full">Save promo strip</button>
          </section>
          <section className="a-card">
            <div className="flex items-baseline justify-between">
              <h2 className="mb-2 font-bold">Most wanted</h2>
              <span className="text-[13px] text-muted">{products.filter((p) => p.is_featured).length} featured</span>
            </div>
            <p className="mb-2 text-[13px] text-muted">Tick products to show in the Most wanted section. The first four appear.</p>
            <div className="flex max-h-80 flex-col overflow-y-auto">
              {products.map((p) => (
                <label key={p.id} className="flex min-h-11 items-center justify-between gap-3 border-b border-[#EFEDE9] text-sm last:border-0">
                  {p.name}
                  <input type="checkbox" className="h-5 w-5" checked={p.is_featured} onChange={() => toggleFeatured(p)} />
                </label>
              ))}
              {products.length === 0 && <p className="text-sm text-muted">No active products yet.</p>}
            </div>
          </section>
        </div>
      </div>
    </>
  )
}
