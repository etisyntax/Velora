import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ProductCard, { HeartButton, ImageSlot } from '../components/ProductCard'
import { useCart } from '../context/CartContext'
import { fetchProduct, fetchProducts, fetchReviews } from '../lib/api'
import { colourList, naira, sortSizes } from '../lib/store'

function Stars({ value }) {
  const full = Math.round(value)
  return (
    <span className="tracking-[2px]" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {'★★★★★'.slice(0, full)}
      <span className="text-field">{'★★★★★'.slice(full)}</span>
    </span>
  )
}

export default function Product() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const cart = useCart()
  const [product, setProduct] = useState(undefined)
  const [reviews, setReviews] = useState([])
  const [related, setRelated] = useState([])
  const [colour, setColour] = useState(null)
  const [size, setSize] = useState(null)
  const [imageIndex, setImageIndex] = useState(0)
  const [added, setAdded] = useState(false)
  const lastAdd = useRef(0)

  useEffect(() => {
    setProduct(undefined)
    setSize(null)
    setImageIndex(0)
    fetchProduct(slug)
      .then((p) => {
        setProduct(p)
        if (!p) return
        const colours = colourList(p.variants)
        // Start on the first colour that has stock
        const firstInStock = colours.find((c) => p.variants.some((v) => v.colour === c.name && v.stock > 0))
        setColour((firstInStock || colours[0])?.name ?? null)
        fetchReviews(p.id).then(setReviews).catch(() => {})
        fetchProducts()
          .then((all) => setRelated(all.filter((x) => x.id !== p.id).slice(0, 4)))
          .catch(() => {})
      })
      .catch(() => setProduct(null))
  }, [slug])

  const images = useMemo(
    () => [...(product?.images || [])].sort((a, b) => a.sort_order - b.sort_order),
    [product]
  )

  if (product === undefined) {
    return <div className="wrap py-24 text-muted">Loading…</div>
  }
  if (product === null) {
    return (
      <div className="wrap py-24">
        <h1 className="display text-4xl">Not found</h1>
        <p className="mt-3 text-muted">This piece is no longer available.</p>
        <Link to="/shop" className="btn mt-6">Back to shop</Link>
      </div>
    )
  }

  const colours = colourList(product.variants)
  const sizes = sortSizes([...new Set(product.variants.map((v) => v.size))])
  const variantFor = (s) => product.variants.find((v) => v.colour === colour && v.size === s)
  const selected = size ? variantFor(size) : null
  const stock = selected?.stock ?? 0
  const threshold = product.low_stock_threshold ?? 3
  const canAdd = selected && stock > 0
  const inBag = cart.items.find((i) => i.variantId === selected?.id)?.quantity || 0
  const atLimit = canAdd && inBag >= stock
  const onSale = product.compare_at_price > product.price
  const avg = reviews.length ? reviews.reduce((n, r) => n + r.rating, 0) / reviews.length : 0

  function addToBag() {
    if (!canAdd || atLimit) return
    // A double tap should add one item, not two
    if (Date.now() - lastAdd.current < 800) return
    lastAdd.current = Date.now()
    cart.add({
      variantId: selected.id,
      productId: product.id,
      slug: product.slug,
      name: product.name,
      colour: selected.colour,
      size: selected.size,
      price: Number(product.price),
      image: images[0]?.url || null,
      stock: selected.stock,
    })
    setAdded(true)
    cart.openDrawer()
  }

  return (
    <>
      <div className="wrap pt-7 text-[13px] text-muted">
        <Link to="/" className="hover:text-ink">Home</Link> /{' '}
        <Link to="/shop" className="hover:text-ink">Shop</Link>
        {product.category && (
          <> / <Link to={`/shop?category=${product.category.slug}`} className="hover:text-ink">{product.category.name}</Link></>
        )}
      </div>

      <section className="wrap rise flex flex-wrap gap-14 pt-6">
        {/* Gallery */}
        <div className="flex min-w-0 flex-[999_1_560px] flex-col-reverse gap-4 md:flex-row">
          {images.length > 1 && (
            <div className="flex gap-3 md:w-[88px] md:flex-none md:flex-col">
              {images.map((img, i) => (
                <button
                  key={img.url}
                  onClick={() => setImageIndex(i)}
                  aria-label={`Show image ${i + 1}`}
                  className={`h-[116px] w-[88px] flex-none overflow-hidden rounded-2xl transition-opacity ${i === imageIndex ? 'outline outline-2 outline-offset-2 outline-ink' : 'opacity-70 hover:opacity-100'}`}
                >
                  <ImageSlot src={img.url} alt="" />
                </button>
              ))}
            </div>
          )}
          <div className="relative aspect-[4/5] min-w-0 flex-1 overflow-hidden rounded-[28px]">
            <div key={imageIndex} className="page h-full w-full"><ImageSlot src={images[imageIndex]?.url} alt={product.name} label="Product photo" /></div>
            {images.length > 1 && (
              <div className="num absolute bottom-4 right-4 rounded-full bg-cream/95 px-3 py-1.5 text-xs">
                {imageIndex + 1} / {images.length}
              </div>
            )}
          </div>
        </div>

        {/* Details */}
        <div className="max-w-[480px] flex-1 basis-[360px]">
          {product.is_new && <span className="pill bg-ink text-cream">New in</span>}
          <h1 className="display mb-3 mt-3 text-[38px] leading-[0.95] md:text-[52px]">{product.name}</h1>
          {reviews.length > 0 && (
            <div className="flex items-center gap-3 text-sm">
              <Stars value={avg} />
              <a href="#reviews" className="underline">{avg.toFixed(1)} · {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}</a>
            </div>
          )}
          <div className="num mt-5 text-2xl">
            {onSale ? (
              <>
                <s className="mr-2 text-lg font-normal text-muted">{naira(product.compare_at_price)}</s>
                <span className="text-accent">{naira(product.price)}</span>
              </>
            ) : (
              naira(product.price)
            )}
          </div>

          <div className="mt-8">
            <div className="mb-3 text-sm"><span className="kicker">Colour</span> <span className="ml-1.5">{colour}</span></div>
            <div className="flex flex-wrap gap-3">
              {colours.map((c) => (
                <button
                  key={c.name}
                  onClick={() => { setColour(c.name); setSize(null); setAdded(false) }}
                  aria-label={c.name}
                  aria-pressed={colour === c.name}
                  title={c.name}
                  className="h-11 w-11 rounded-full ring-1 ring-black/10"
                  style={{ background: c.hex, boxShadow: colour === c.name ? '0 0 0 3px #FAFAF8, 0 0 0 5px #111' : 'none' }}
                />
              ))}
            </div>
          </div>

          <div className="mt-7">
            <div className="kicker mb-3">Size</div>
            <div className="grid grid-cols-5 gap-2">
              {sizes.map((s) => {
                const v = variantFor(s)
                const out = !v || v.stock === 0
                const on = size === s
                return (
                  <button
                    key={s}
                    disabled={out}
                    onClick={() => { setSize(s); setAdded(false) }}
                    aria-pressed={on}
                    aria-label={out ? `${s}, sold out` : s}
                    className={`h-12 rounded-xl border text-sm transition-colors ${
                      out
                        ? 'border-line bg-paper text-[#A39A8F] line-through'
                        : on
                          ? 'border-ink bg-ink text-cream'
                          : 'border-line bg-cream hover:border-ink'
                    }`}
                  >
                    {s}
                  </button>
                )
              })}
            </div>
            <div className="mt-3 min-h-5 text-sm" aria-live="polite">
              {!selected && <span className="text-muted">Crossed out sizes are sold out in {colour}</span>}
              {canAdd && stock <= threshold && <span className="font-semibold text-accent">Only {stock} left in this size</span>}
              {canAdd && stock > threshold && <span className="font-semibold text-ok">In stock, ships in 1 to 2 days</span>}
            </div>
          </div>

          <div className="mt-6 flex gap-2.5">
            <button onClick={addToBag} disabled={!canAdd || atLimit} className="btn-accent min-h-14 flex-1">
              {!selected ? 'Select a size' : atLimit ? 'All available stock is in your bag' : 'Add to bag'}
            </button>
            <HeartButton productId={product.id} className="h-14 w-14 border border-line" />
          </div>
          {added && (
            <div className="mt-3 flex items-center justify-between rounded-2xl bg-cream px-4 py-3 text-sm">
              <span>Added to your bag.</span>
              <button className="font-semibold underline" onClick={() => navigate('/bag')}>View bag</button>
            </div>
          )}
          <div className="mt-5 flex flex-col gap-1.5 text-[13px] text-body">
            <span>Free delivery on orders over ₦100,000</span>
            <span>Free returns within 14 days</span>
          </div>
          {product.description && <p className="mt-7 text-[15px] leading-relaxed text-body">{product.description}</p>}
          <div className="mt-5 border-b border-line">
            <details className="border-t border-line py-4 text-sm">
              <summary className="cursor-pointer font-semibold">Delivery and returns</summary>
              <p className="mt-3 leading-relaxed text-body">Standard delivery takes 2 to 4 working days across Nigeria. Express is next working day in Abuja and Lagos. Unworn items can be returned within 14 days.</p>
            </details>
          </div>
        </div>
      </section>

      <section id="reviews" className="wrap scroll-mt-6 pt-24">
        <h2 className="display mb-8 text-3xl md:text-4xl">Reviews</h2>
        {reviews.length === 0 ? (
          <p className="text-muted">No reviews yet. Customers who buy this piece can review it once it has been delivered.</p>
        ) : (
          <div className="flex flex-wrap gap-14">
            <div className="max-w-[340px] flex-1 basis-72">
              <div className="display text-7xl leading-none">{avg.toFixed(1)}</div>
              <div className="mt-2 text-sm text-muted">Based on {reviews.length} verified {reviews.length === 1 ? 'purchase' : 'purchases'}</div>
              <div className="mt-5 flex flex-col gap-2 text-[13px]">
                {[5, 4, 3, 2, 1].map((n) => {
                  const c = reviews.filter((r) => r.rating === n).length
                  return (
                    <div key={n} className="flex items-center gap-2.5">
                      <span className="w-11">{n} star</span>
                      <div className="h-1.5 flex-1 bg-line"><div className="h-1.5 bg-ink" style={{ width: `${(c / reviews.length) * 100}%` }} /></div>
                      <span className="w-6 text-right">{c}</span>
                    </div>
                  )
                })}
              </div>
            </div>
            <div className="min-w-0 flex-[999_1_480px]">
              {reviews.map((r) => (
                <article key={r.id} className="border-t border-line py-6">
                  <div className="flex flex-wrap justify-between gap-2">
                    <Stars value={r.rating} />
                    <span className="text-[13px] text-muted">{new Date(r.created_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  </div>
                  {r.title && <h3 className="mt-2.5 mb-2 font-semibold">{r.title}</h3>}
                  {r.body && <p className="text-[15px] leading-relaxed text-body">{r.body}</p>}
                  <div className="mt-3 text-[13px] text-muted">{r.reviewer_name} · Verified buyer{r.variant_label ? ` · ${r.variant_label}` : ''}</div>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>

      {related.length > 0 && (
        <section className="wrap pt-24">
          <h2 className="display mb-7 text-3xl md:text-4xl">You may also like</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-6">
            {related.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
          </div>
        </section>
      )}
    </>
  )
}
