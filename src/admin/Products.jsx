import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { naira, totalStock } from '../lib/store'
import { PageHead } from './AdminLayout'

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'draft', label: 'Draft' },
  { id: 'low', label: 'Low stock' },
  { id: 'archived', label: 'Archived' },
]

const STATUS_CHIP = {
  active: 'bg-[#E5F0E7] text-ok',
  draft: 'bg-[#F1EFEB] text-[#4A453F]',
  archived: 'bg-paper text-muted',
}

export default function Products() {
  const [products, setProducts] = useState(null)
  const [categories, setCategories] = useState([])
  const [tab, setTab] = useState('all')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')

  function load() {
    supabase
      .from('products')
      .select('id, name, slug, price, compare_at_price, status, low_stock_threshold, category:categories(id, name), images:product_images(url, sort_order), variants:product_variants(stock)')
      .order('created_at', { ascending: false })
      .then(({ data }) => setProducts(data || []))
  }

  useEffect(() => {
    load()
    supabase.from('categories').select('id, name').order('sort_order').then(({ data }) => setCategories(data || []))
  }, [])

  const isLow = (p) => p.variants.some((v) => v.stock > 0 && v.stock <= (p.low_stock_threshold ?? 3))

  const list = useMemo(() => {
    let l = products || []
    if (tab === 'low') l = l.filter(isLow)
    else if (tab !== 'all') l = l.filter((p) => p.status === tab)
    if (cat) l = l.filter((p) => p.category?.id === cat)
    if (q.trim()) l = l.filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase()))
    return l
  }, [products, tab, q, cat])

  const count = (id) =>
    !products ? '' : id === 'all' ? products.length : id === 'low' ? products.filter(isLow).length : products.filter((p) => p.status === id).length

  async function remove(p) {
    if (!window.confirm(`Delete "${p.name}"? This also removes its variants and images. Past orders keep their details.`)) return
    const { error } = await supabase.from('products').delete().eq('id', p.id)
    if (error) window.alert(error.message)
    else load()
  }

  const variantCount = (products || []).reduce((n, p) => n + p.variants.length, 0)

  return (
    <>
      <PageHead title="Products" sub={products ? `${products.length} products · ${variantCount} variants` : 'Loading'}>
        <Link to="/admin/products/new" className="a-btn h-12">+ Add product</Link>
      </PageHead>

      <div className="a-card mt-6 overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-3 py-3 md:px-4">
          <div className="flex flex-wrap gap-1" role="tablist">
            {TABS.map((t) => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`h-9 rounded-full px-3.5 text-sm transition-colors ${tab === t.id ? 'bg-ink font-semibold text-cream' : 'hover:bg-paper'}`}>
                {t.label} ({count(t.id)})
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <label htmlFor="pq" className="sr-only">Search products</label>
            <input id="pq" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" className="a-field h-10 w-52" />
            <label htmlFor="pc" className="sr-only">Category</label>
            <select id="pc" value={cat} onChange={(e) => setCat(e.target.value)} className="a-field h-10 w-auto">
              <option value="">All categories</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="a-table min-w-[820px]">
            <thead>
              <tr>
                <th scope="col" style={{ width: '34%' }}>Product</th>
                <th scope="col" style={{ width: '14%' }}>Category</th>
                <th scope="col" style={{ width: '12%' }}>Price</th>
                <th scope="col" style={{ width: '10%' }}>Variants</th>
                <th scope="col" style={{ width: '12%' }}>Stock</th>
                <th scope="col" style={{ width: '9%' }}>Status</th>
                <th scope="col" style={{ width: '9%' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => {
                const img = [...p.images].sort((a, b) => a.sort_order - b.sort_order)[0]?.url
                const stock = totalStock(p.variants)
                const lowCount = p.variants.filter((v) => v.stock > 0 && v.stock <= (p.low_stock_threshold ?? 3)).length
                return (
                  <tr key={p.id} className="hover:bg-paper/60">
                    <th scope="row" className="font-semibold">
                      <Link to={`/admin/products/${p.id}`} className="flex items-center gap-3 hover:text-accent">
                        <span className="h-14 w-11 flex-none overflow-hidden rounded-xl bg-stone">{img && <img src={img} alt="" className="h-full w-full object-cover" />}</span>
                        {p.name}
                      </Link>
                    </th>
                    <td>{p.category?.name || 'None'}</td>
                    <td>
                      {p.compare_at_price > p.price ? (
                        <><s className="text-muted">{naira(p.compare_at_price)}</s><br /><b className="text-accent">{naira(p.price)}</b></>
                      ) : naira(p.price)}
                    </td>
                    <td>{p.variants.length}</td>
                    <td>
                      {stock === 0 ? <span className="font-semibold text-accent">Sold out</span> : <div>{stock} units</div>}
                      {lowCount > 0 && <div className="text-xs font-semibold text-accent">{lowCount} low</div>}
                    </td>
                    <td><span className={`chip ${STATUS_CHIP[p.status]}`}>{p.status}</span></td>
                    <td className="whitespace-nowrap">
                      <Link to={`/admin/products/${p.id}`} className="p-1.5 text-[13px] font-semibold underline">Edit</Link>
                      <button onClick={() => remove(p)} className="p-1.5 text-[13px] font-semibold text-accent underline">Delete</button>
                    </td>
                  </tr>
                )
              })}
              {products && list.length === 0 && (
                <tr><td colSpan={7} className="py-10 text-center text-muted">No products match.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
