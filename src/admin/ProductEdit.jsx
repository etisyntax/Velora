import { useEffect, useState } from 'react'
import useLock from '../lib/useLock'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { sortSizes } from '../lib/store'
import { PageHead } from './AdminLayout'

const EMPTY = {
  name: '',
  slug: '',
  description: '',
  category_id: '',
  gender: 'unisex',
  price: '',
  compare_at_price: '',
  status: 'draft',
  is_new: true,
  is_featured: false,
  low_stock_threshold: 3,
}

const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
const key = (c, s) => `${c}|${s}`

export default function ProductEdit() {
  const { id } = useParams()
  const isNew = id === 'new'
  const navigate = useNavigate()

  const [form, setForm] = useState(EMPTY)
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const [categories, setCategories] = useState([])
  const [colours, setColours] = useState([])
  const [sizes, setSizes] = useState([])
  const [stock, setStock] = useState({})
  const [images, setImages] = useState([])
  const [newColour, setNewColour] = useState({ name: '', hex: '#111111' })
  const [newSize, setNewSize] = useState('')
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [msg, setMsg] = useState(null)
  const lock = useLock()
  const [folder] = useState(() => (isNew ? crypto.randomUUID() : id))

  useEffect(() => {
    supabase.from('categories').select('id, name').order('sort_order').then(({ data }) => setCategories(data || []))
    if (isNew) return
    supabase
      .from('products')
      .select('*, images:product_images(url, sort_order), variants:product_variants(colour, colour_hex, size, stock)')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => {
        setLoading(false)
        if (!data) return setMsg({ ok: false, text: 'Product not found.' })
        setForm({
          ...EMPTY,
          ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, data[k] ?? EMPTY[k]])),
          category_id: data.category_id || '',
          compare_at_price: data.compare_at_price ?? '',
        })
        const cs = []
        for (const v of data.variants) if (!cs.find((c) => c.name === v.colour)) cs.push({ name: v.colour, hex: v.colour_hex || '#CFCAC2' })
        setColours(cs)
        setSizes(sortSizes([...new Set(data.variants.map((v) => v.size))]))
        setStock(Object.fromEntries(data.variants.map((v) => [key(v.colour, v.size), v.stock])))
        setImages([...data.images].sort((a, b) => a.sort_order - b.sort_order).map((i) => i.url))
      })
  }, [id, isNew])

  const set = (k) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((f) => {
      const next = { ...f, [k]: value }
      if (k === 'name' && !slugTouched) next.slug = slugify(value)
      return next
    })
  }

  function addColour() {
    const name = newColour.name.trim()
    if (!name || colours.some((c) => c.name.toLowerCase() === name.toLowerCase())) return
    setColours((c) => [...c, { name, hex: newColour.hex }])
    setNewColour({ name: '', hex: '#111111' })
  }

  function addSizes(list) {
    setSizes((s) => sortSizes([...new Set([...s, ...list.map((x) => x.trim()).filter(Boolean)])]))
  }

  async function upload(e) {
    const files = [...e.target.files]
    e.target.value = ''
    if (!files.length) return
    setUploading(true)
    for (const file of files) {
      const path = `products/${folder}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.]+/g, '-')}`
      const { error } = await supabase.storage.from('store-images').upload(path, file, { cacheControl: '31536000' })
      if (error) {
        setMsg({ ok: false, text: `Upload failed: ${error.message}` })
        continue
      }
      const { data } = supabase.storage.from('store-images').getPublicUrl(path)
      setImages((imgs) => [...imgs, data.publicUrl])
    }
    setUploading(false)
  }

  function moveImage(i, dir) {
    setImages((imgs) => {
      const next = [...imgs]
      const j = i + dir
      if (j < 0 || j >= next.length) return imgs
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })
  }

  async function save(e) {
    e.preventDefault()
    setMsg(null)
    if (!colours.length || !sizes.length) return setMsg({ ok: false, text: 'Add at least one colour and one size.' })
    setSaving(true)
    try {
      const row = {
        name: form.name.trim(),
        slug: form.slug || slugify(form.name),
        description: form.description || null,
        category_id: form.category_id || null,
        gender: form.gender,
        price: Number(String(form.price).replace(/,/g, '')),
        compare_at_price: form.compare_at_price === '' ? null : Number(String(form.compare_at_price).replace(/,/g, '')),
        status: form.status,
        is_new: form.is_new,
        is_featured: form.is_featured,
        low_stock_threshold: Number(form.low_stock_threshold) || 0,
      }

      let productId = id
      if (isNew) {
        const { data, error } = await supabase.from('products').insert(row).select('id').single()
        if (error) throw error
        productId = data.id
      } else {
        const { error } = await supabase.from('products').update(row).eq('id', id)
        if (error) throw error
      }

      // Variants: one row per colour and size, keeping existing ids
      const rows = colours.flatMap((c) =>
        sizes.map((s) => ({
          product_id: productId,
          colour: c.name,
          colour_hex: c.hex,
          size: s,
          stock: Math.max(0, parseInt(stock[key(c.name, s)], 10) || 0),
        }))
      )
      const { error: vErr } = await supabase.from('product_variants').upsert(rows, { onConflict: 'product_id,colour,size' })
      if (vErr) throw vErr
      const { data: existing } = await supabase.from('product_variants').select('id, colour, size').eq('product_id', productId)
      const keep = new Set(rows.map((r) => key(r.colour, r.size)))
      const drop = (existing || []).filter((v) => !keep.has(key(v.colour, v.size))).map((v) => v.id)
      if (drop.length) await supabase.from('product_variants').delete().in('id', drop)

      // Images: rewrite in the current order
      await supabase.from('product_images').delete().eq('product_id', productId)
      if (images.length) {
        const { error: iErr } = await supabase
          .from('product_images')
          .insert(images.map((url, i) => ({ product_id: productId, url, sort_order: i })))
        if (iErr) throw iErr
      }

      setMsg({ ok: true, text: 'Saved.' })
      if (isNew) navigate(`/admin/products/${productId}`, { replace: true })
    } catch (err) {
      setMsg({ ok: false, text: err.message?.includes('duplicate') ? 'That URL name is already used by another product.' : err.message })
    }
    setSaving(false)
  }

  async function remove() {
    if (!window.confirm(`Delete "${form.name}"?`)) return
    const { error } = await supabase.from('products').delete().eq('id', id)
    if (error) return setMsg({ ok: false, text: error.message })
    navigate('/admin/products')
  }

  if (loading) return <p className="text-muted">Loading…</p>

  const total = colours.reduce((n, c) => n + sizes.reduce((m, s) => m + (parseInt(stock[key(c.name, s)], 10) || 0), 0), 0)
  const threshold = Number(form.low_stock_threshold) || 0

  return (
    <form onSubmit={lock(save)}>
      <Link to="/admin/products" className="text-sm">← Products</Link>
      <div className="mt-3">
        <PageHead title={isNew ? 'New product' : form.name || 'Product'}>
          {!isNew && form.status === 'active' && <Link to={`/product/${form.slug}`} target="_blank" className="a-btn-ghost">Preview</Link>}
          <button className="a-btn" disabled={saving || uploading}>{saving ? 'Saving…' : 'Save'}</button>
        </PageHead>
      </div>
      {msg && <p className={`mt-4 text-sm font-semibold ${msg.ok ? 'text-ok' : 'text-accent'}`} role="status">{msg.text}</p>}

      <div className="mt-6 flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-4">
          <section className="a-card">
            <h2 className="mb-4 font-bold">Details</h2>
            <div className="flex flex-col gap-3.5">
              <label className="label">Product name<input className="a-field" required value={form.name} onChange={set('name')} /></label>
              <label className="label">URL name<input className="a-field" value={form.slug} onChange={(e) => { setSlugTouched(true); setForm((f) => ({ ...f, slug: slugify(e.target.value) })) }} /></label>
              <label className="label">Description<textarea className="a-field h-28 resize-y py-2.5 leading-normal" value={form.description || ''} onChange={set('description')} /></label>
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                <label className="label">Price (₦)<input className="a-field" required inputMode="numeric" value={form.price} onChange={set('price')} /></label>
                <label className="label">Was price (₦)<input className="a-field" inputMode="numeric" placeholder="For sale items" value={form.compare_at_price} onChange={set('compare_at_price')} /></label>
                <label className="label">Category
                  <select className="a-field" value={form.category_id} onChange={set('category_id')}>
                    <option value="">None</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </label>
                <label className="label">For
                  <select className="a-field" value={form.gender} onChange={set('gender')}>
                    <option value="women">Women</option><option value="men">Men</option><option value="unisex">Everyone</option>
                  </select>
                </label>
              </div>
            </div>
          </section>

          <section className="a-card">
            <div className="flex flex-wrap justify-between gap-2">
              <h2 className="mb-4 font-bold">Images</h2>
              <span className="text-[13px] text-muted">The first image is the cover. The second shows on hover.</span>
            </div>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-3">
              {images.map((url, i) => (
                <div key={url} className={`group relative aspect-[3/4] overflow-hidden rounded-2xl bg-stone ${i === 0 ? 'outline outline-2 outline-ink' : ''}`}>
                  <img src={url} alt="" className="h-full w-full object-cover" />
                  {i === 0 && <span className="absolute left-1.5 top-1.5 bg-ink px-1.5 py-0.5 text-[10px] font-semibold uppercase text-white">Cover</span>}
                  <div className="absolute inset-x-0 bottom-0 flex justify-between bg-white/95 text-xs">
                    <button type="button" onClick={() => moveImage(i, -1)} className="h-9 flex-1" aria-label="Move left" disabled={i === 0}>←</button>
                    <button type="button" onClick={() => setImages((imgs) => imgs.filter((u) => u !== url))} className="h-9 flex-1 text-accent" aria-label="Remove image">✕</button>
                    <button type="button" onClick={() => moveImage(i, 1)} className="h-9 flex-1" aria-label="Move right" disabled={i === images.length - 1}>→</button>
                  </div>
                </div>
              ))}
              <label className="flex aspect-[3/4] cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-field bg-paper text-[13px] hover:border-ink">
                <span className="text-2xl" aria-hidden="true">+</span>
                {uploading ? 'Uploading…' : 'Upload'}
                <input type="file" accept="image/*" multiple className="sr-only" onChange={upload} />
              </label>
            </div>
          </section>

          <section className="a-card">
            <h2 className="mb-4 font-bold">Variants</h2>
            <div className="text-[13px] font-semibold">Colours</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {colours.map((c) => (
                <span key={c.name} className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-white pl-3 text-[13px]">
                  <span className="h-3.5 w-3.5 rounded-full border border-field" style={{ background: c.hex }} />{c.name}
                  <button type="button" onClick={() => setColours((cs) => cs.filter((x) => x.name !== c.name))} className="h-9 px-2.5" aria-label={`Remove ${c.name}`}>×</button>
                </span>
              ))}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <label className="sr-only" htmlFor="cname">Colour name</label>
              <input id="cname" className="a-field h-10 w-40" placeholder="Colour name" value={newColour.name} onChange={(e) => setNewColour((c) => ({ ...c, name: e.target.value }))} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addColour())} />
              <label className="sr-only" htmlFor="chex">Swatch colour</label>
              <input id="chex" type="color" className="h-10 w-12 rounded-xl border border-line bg-white p-1" value={newColour.hex} onChange={(e) => setNewColour((c) => ({ ...c, hex: e.target.value }))} />
              <button type="button" onClick={addColour} className="a-btn-ghost h-10">Add colour</button>
            </div>

            <div className="mt-5 text-[13px] font-semibold">Sizes</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {sizes.map((s) => (
                <span key={s} className="inline-flex h-9 items-center rounded-full border border-line bg-white pl-3 text-[13px]">
                  {s}
                  <button type="button" onClick={() => setSizes((ss) => ss.filter((x) => x !== s))} className="h-9 px-2.5" aria-label={`Remove size ${s}`}>×</button>
                </span>
              ))}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <label className="sr-only" htmlFor="sname">Size</label>
              <input id="sname" className="a-field h-10 w-28" placeholder="Size" value={newSize} onChange={(e) => setNewSize(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSizes([newSize]); setNewSize('') } }} />
              <button type="button" onClick={() => { addSizes([newSize]); setNewSize('') }} className="a-btn-ghost h-10">Add size</button>
              <button type="button" onClick={() => addSizes(['XS', 'S', 'M', 'L', 'XL'])} className="a-btn-ghost h-10">XS to XL</button>
              <button type="button" onClick={() => addSizes(['38', '39', '40', '41', '42', '43', '44'])} className="a-btn-ghost h-10">Shoe 38 to 44</button>
              <button type="button" onClick={() => addSizes(['One size'])} className="a-btn-ghost h-10">One size</button>
            </div>

            {colours.length > 0 && sizes.length > 0 && (
              <div className="mt-6">
                <div className="mb-2 flex flex-wrap justify-between gap-2 text-[13px]">
                  <b>Stock per variant</b>
                  <span className="text-muted">Customers cannot order a variant at 0</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="a-table min-w-[480px]">
                    <thead>
                      <tr>
                        <th scope="col" style={{ width: '22%' }}>Colour</th>
                        {sizes.map((s) => <th key={s} scope="col" style={{ width: `${78 / sizes.length}%` }}>{s}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {colours.map((c) => (
                        <tr key={c.name}>
                          <th scope="row" className="font-semibold">{c.name}</th>
                          {sizes.map((s) => {
                            const k = key(c.name, s)
                            const v = parseInt(stock[k], 10) || 0
                            const cls = v === 0 ? 'bg-paper text-muted' : v <= threshold ? 'border-accent font-bold text-accent' : ''
                            return (
                              <td key={s} className="px-2 py-2">
                                <input
                                  aria-label={`${c.name} ${s} stock`}
                                  inputMode="numeric"
                                  value={stock[k] ?? 0}
                                  onChange={(e) => setStock((st) => ({ ...st, [k]: e.target.value.replace(/[^0-9]/g, '') }))}
                                  className={`num h-10 w-full min-w-14 rounded-xl border border-line text-center text-sm ${cls}`}
                                />
                              </td>
                            )
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-3 flex flex-wrap gap-5 text-[13px] text-[#4A453F]">
                  <span><b className="text-accent">Red</b> = {threshold} or fewer left</span>
                  <span>Grey = sold out</span>
                  <span>Total: {total} units</span>
                </div>
              </div>
            )}
          </section>
        </div>

        <div className="flex flex-1 basis-72 flex-col gap-4">
          <section className="a-card">
            <h2 className="mb-4 font-bold">Status</h2>
            <label className="label">Visibility
              <select className="a-field" value={form.status} onChange={set('status')}>
                <option value="active">Active, visible in store</option>
                <option value="draft">Draft, hidden</option>
                <option value="archived">Archived</option>
              </select>
            </label>
          </section>
          <section className="a-card">
            <h2 className="mb-2 font-bold">Homepage</h2>
            <label className="flex min-h-11 items-center justify-between gap-3 text-sm">Show in New in<input type="checkbox" className="h-5 w-5" checked={form.is_new} onChange={set('is_new')} /></label>
            <label className="flex min-h-11 items-center justify-between gap-3 text-sm">Show in Most wanted<input type="checkbox" className="h-5 w-5" checked={form.is_featured} onChange={set('is_featured')} /></label>
          </section>
          <section className="a-card">
            <h2 className="mb-4 font-bold">Stock alerts</h2>
            <label className="label">Low stock warning at<input className="a-field" inputMode="numeric" value={form.low_stock_threshold} onChange={set('low_stock_threshold')} /></label>
          </section>
          {!isNew && (
            <button type="button" onClick={lock(remove)} className="h-11 rounded-full border border-accent text-sm font-semibold text-accent hover:bg-accent hover:text-cream">
              Delete product
            </button>
          )}
        </div>
      </div>
    </form>
  )
}
