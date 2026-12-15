import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import ProductCard, { CardSkeleton } from '../components/ProductCard'
import { fetchCategories, fetchProducts } from '../lib/api'
import { colourList, sortSizes, totalStock } from '../lib/store'

const PAGE = 12

export default function Shop() {
  const [params, setParams] = useSearchParams()
  const [products, setProducts] = useState(null)
  const [categories, setCategories] = useState([])
  const [shown, setShown] = useState(PAGE)
  const [filtersOpen, setFiltersOpen] = useState(false)

  useEffect(() => {
    fetchProducts().then(setProducts).catch(() => setProducts([]))
    fetchCategories().then(setCategories).catch(() => {})
  }, [])

  const f = {
    gender: params.get('gender'),
    category: params.get('category'),
    size: params.get('size'),
    colour: params.get('colour'),
    inStock: params.get('instock') === '1',
    sale: params.get('sale') === '1',
    isNew: params.get('new') === '1',
    sort: params.get('sort') || 'featured',
  }

  function set(key, value) {
    const next = new URLSearchParams(params)
    if (value === null || value === false || value === '') next.delete(key)
    else next.set(key, value === true ? '1' : value)
    setParams(next, { replace: true })
    setShown(PAGE)
    if (key === 'category') window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Options shown in the filters come from the real catalogue
  const options = useMemo(() => {
    const all = (products || []).flatMap((p) => p.variants || [])
    return {
      sizes: sortSizes([...new Set(all.map((v) => v.size))]),
      colours: colourList(all),
    }
  }, [products])

  // Everything except the category filter, so the category tabs can show counts
  const base = useMemo(() => {
    let list = [...(products || [])]
    if (f.gender) list = list.filter((p) => p.gender === f.gender || p.gender === 'unisex')
    if (f.isNew) list = list.filter((p) => p.is_new)
    if (f.sale) list = list.filter((p) => p.compare_at_price > p.price)
    if (f.size || f.colour || f.inStock) {
      list = list.filter((p) =>
        (p.variants || []).some(
          (v) =>
            (!f.size || v.size === f.size) &&
            (!f.colour || v.colour === f.colour) &&
            (!f.inStock || v.stock > 0)
        )
      )
    }
    const order = Object.fromEntries(categories.map((c, i) => [c.slug, i]))
    const rank = (p) => order[p.category?.slug] ?? 99
    const newest = (a, b) => new Date(b.created_at) - new Date(a.created_at)
    if (f.sort === 'price-asc') list.sort((a, b) => a.price - b.price)
    else if (f.sort === 'price-desc') list.sort((a, b) => b.price - a.price)
    else if (f.sort === 'newest') list.sort(newest)
    else {
      // Featured: grouped by department (clothing, then shoes, then accessories),
      // the gender's own pieces before unisex ones, featured first, then newest
      list.sort(
        (a, b) =>
          rank(a) - rank(b) ||
          (f.gender ? (a.gender === 'unisex') - (b.gender === 'unisex') : 0) ||
          (b.is_featured === true) - (a.is_featured === true) ||
          newest(a, b)
      )
    }
    // Sold out items drop to the end of their group
    const inStock = (p) => totalStock(p.variants) > 0
    if (f.sort === 'featured') list.sort((a, b) => rank(a) - rank(b) || inStock(b) - inStock(a))
    else list.sort((a, b) => inStock(b) - inStock(a))
    return list
  }, [products, categories, params]) // eslint-disable-line react-hooks/exhaustive-deps

  const results = useMemo(
    () => (f.category ? base.filter((p) => p.category?.slug === f.category) : base),
    [base, f.category]
  )

  // Departments that actually have pieces right now, with counts
  const departments = useMemo(
    () =>
      categories
        .map((c) => ({ ...c, count: base.filter((p) => p.category?.slug === c.slug).length }))
        .filter((c) => c.count > 0),
    [categories, base]
  )

  // With no department picked and the Featured sort, show the shop in sections
  const grouped = !f.category && f.sort === 'featured' && departments.length > 1
  const PER_SECTION = 6

  const title = f.isNew
    ? 'New in'
    : f.sale
      ? 'Sale'
      : f.category
        ? categories.find((c) => c.slug === f.category)?.name || 'Shop'
        : f.gender
          ? f.gender === 'women' ? 'Women' : 'Men'
          : 'All pieces'

  const chips = [
    f.size && { key: 'size', label: `Size: ${f.size}` },
    f.colour && { key: 'colour', label: `Colour: ${f.colour}` },
    f.inStock && { key: 'instock', label: 'In stock only' },
  ].filter(Boolean)

  const tabCls = (on) =>
    `shrink-0 whitespace-nowrap rounded-full border px-4 py-2.5 text-[13px] font-semibold transition-colors ${
      on ? 'border-ink bg-ink text-cream' : 'border-line bg-cream text-body hover:border-ink'
    }`

  const pill = (on) =>
    `h-10 min-w-11 rounded-full border px-3.5 text-[13px] transition-colors ${on ? 'border-ink bg-ink text-cream' : 'border-line bg-cream hover:border-ink'}`

  return (
    <div className="wrap pb-10 pt-10">
      <div className="text-[13px] text-muted">
        <Link to="/" className="hover:text-ink">Home</Link> / {title}
      </div>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-[44px] leading-[0.92] md:text-[72px]">{title}</h1>
          <div className="mt-2.5 text-[15px] text-muted">
            {products ? `${results.length} ${results.length === 1 ? 'piece' : 'pieces'}` : 'Loading'}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button className="btn-ghost min-h-11 px-5 lg:hidden" onClick={() => setFiltersOpen((o) => !o)} aria-expanded={filtersOpen}>
            Filters
          </button>
          <label htmlFor="sort" className="kicker">Sort</label>
          <select id="sort" value={f.sort} onChange={(e) => set('sort', e.target.value)} className="h-11 rounded-full border border-line bg-cream px-4 text-sm">
            <option value="featured">Featured</option>
            <option value="newest">Newest first</option>
            <option value="price-asc">Price, low to high</option>
            <option value="price-desc">Price, high to low</option>
          </select>
        </div>
      </div>

      {departments.length > 1 && (
        <nav className="no-scrollbar -mx-4 mt-7 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0" aria-label="Departments">
          <button onClick={() => set('category', null)} aria-pressed={!f.category} className={tabCls(!f.category)}>
            All <span className="num ml-1 text-[11px] opacity-60">{base.length}</span>
          </button>
          {departments.map((c) => (
            <button key={c.id} onClick={() => set('category', c.slug)} aria-pressed={f.category === c.slug} className={tabCls(f.category === c.slug)}>
              {c.name} <span className="num ml-1 text-[11px] opacity-60">{c.count}</span>
            </button>
          ))}
        </nav>
      )}

      {chips.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {chips.map((c) => (
            <button key={c.key} onClick={() => set(c.key, null)} className="flex items-center gap-2 rounded-full bg-ink px-3.5 py-2 text-[13px] text-cream">
              {c.label} <span aria-hidden="true">×</span>
              <span className="sr-only">remove filter</span>
            </button>
          ))}
          <button onClick={() => setParams({}, { replace: true })} className="px-1 py-2 text-[13px] underline">Clear all</button>
        </div>
      )}

      <div className="mt-8 flex flex-wrap gap-12">
        <aside className={`${filtersOpen ? 'flex' : 'hidden'} w-full flex-col gap-8 rounded-[24px] bg-cream p-5 lg:flex lg:w-64 lg:self-start`}>
          <div>
            <div className="kicker mb-3">Category</div>
            <div className="flex flex-col">
              {categories.map((c) => (
                <label key={c.id} className="flex min-h-8 items-center gap-2.5 text-sm">
                  <input type="checkbox" checked={f.category === c.slug} onChange={(e) => set('category', e.target.checked ? c.slug : null)} />
                  {c.name}
                </label>
              ))}
            </div>
          </div>
          {options.sizes.length > 0 && (
            <div>
              <div className="kicker mb-3">Size</div>
              <div className="flex flex-wrap gap-2">
                {options.sizes.map((s) => (
                  <button key={s} className={pill(f.size === s)} aria-pressed={f.size === s} onClick={() => set('size', f.size === s ? null : s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {options.colours.length > 0 && (
            <div>
              <div className="kicker mb-3">Colour</div>
              <div className="flex flex-wrap gap-2.5">
                {options.colours.map((c) => (
                  <button
                    key={c.name}
                    aria-label={c.name}
                    aria-pressed={f.colour === c.name}
                    title={c.name}
                    onClick={() => set('colour', f.colour === c.name ? null : c.name)}
                    className="h-8 w-8 rounded-full border border-field"
                    style={{ background: c.hex, boxShadow: f.colour === c.name ? '0 0 0 2px #FAFAF8, 0 0 0 3px #111' : 'none' }}
                  />
                ))}
              </div>
            </div>
          )}
          <div>
            <div className="kicker mb-3">Availability</div>
            <label className="flex min-h-8 items-center gap-2.5 text-sm">
              <input type="checkbox" checked={f.inStock} onChange={(e) => set('instock', e.target.checked)} /> In stock only
            </label>
            <label className="flex min-h-8 items-center gap-2.5 text-sm">
              <input type="checkbox" checked={f.sale} onChange={(e) => set('sale', e.target.checked)} /> On sale
            </label>
          </div>
        </aside>

        <section className="min-w-0 flex-[999_1_560px]">
          {products === null ? (
            <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:gap-x-5 xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i} />)}
            </div>
          ) : grouped ? (
            <div className="flex flex-col gap-16 md:gap-20">
              {departments.map((c) => {
                const items = base.filter((p) => p.category?.slug === c.slug)
                return (
                  <section key={c.id} aria-labelledby={`dept-${c.slug}`}>
                    <div className="mb-6 flex items-end justify-between gap-4 border-b border-line pb-4">
                      <h2 id={`dept-${c.slug}`} className="display text-[30px] leading-none md:text-[40px]">{c.name}</h2>
                      <button onClick={() => set('category', c.slug)} className="shrink-0 text-[13px] font-semibold underline underline-offset-4 hover:text-accent">
                        {items.length > PER_SECTION ? `See all ${items.length}` : 'View'}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:gap-x-5 xl:grid-cols-3">
                      {items.slice(0, PER_SECTION).map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
                    </div>
                  </section>
                )
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:gap-x-5 xl:grid-cols-3">
              {results.slice(0, shown).map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
            </div>
          )}
          {products && results.length === 0 && (
            <div className="py-16 text-center">
              <p className="text-muted">Nothing matches those filters yet.</p>
              <button onClick={() => setParams({}, { replace: true })} className="btn-ghost mt-5">Clear filters</button>
            </div>
          )}
          {products && !grouped && results.length > shown && (
            <div className="mt-14 flex flex-col items-center gap-4">
              <div className="text-sm text-muted">Showing {shown} of {results.length}</div>
              <button className="btn-ghost" onClick={() => setShown((n) => n + PAGE)}>Load more</button>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
