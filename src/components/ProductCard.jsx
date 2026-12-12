import { Link, useNavigate } from 'react-router-dom'
import { useWishlist } from '../context/WishlistContext'
import { colourList, naira, totalStock } from '../lib/store'
import Reveal from './Reveal'

export function ImageSlot({ src, alt, label = 'Product photo', className = '', dark = false }) {
  if (src) return <img src={src} alt={alt} loading="lazy" className={`h-full w-full object-cover ${className}`} />
  return (
    <div
      className={`flex h-full w-full items-center justify-center text-[11px] uppercase tracking-[0.12em] ${dark ? 'bg-[#2A2724] text-[#8C857C]' : 'bg-stone text-muted'} ${className}`}
      role="img"
      aria-label={alt || label}
    >
      {label}
    </div>
  )
}

export function HeartButton({ productId, className = '' }) {
  const wishlist = useWishlist()
  const navigate = useNavigate()
  const saved = wishlist.has(productId)

  async function onClick(e) {
    e.preventDefault()
    const ok = await wishlist.toggle(productId)
    if (!ok) navigate('/signin?next=/wishlist')
  }

  return (
    <button
      onClick={onClick}
      aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
      aria-pressed={saved}
      className={`flex h-10 w-10 items-center justify-center rounded-full bg-white ${className}`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill={saved ? '#8A2B1E' : 'none'} stroke={saved ? '#8A2B1E' : '#111'} strokeWidth="1.8" aria-hidden="true">
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
      </svg>
    </button>
  )
}

export default function ProductCard({ product, index = 0 }) {
  const imgs = [...(product.images || [])].sort((a, b) => a.sort_order - b.sort_order)
  const colours = colourList(product.variants)
  const stock = totalStock(product.variants)
  const onSale = product.compare_at_price && product.compare_at_price > product.price
  const lowest = Math.min(...(product.variants || []).filter((v) => v.stock > 0).map((v) => v.stock))
  const low = stock > 0 && lowest <= (product.low_stock_threshold ?? 3)

  let tag = null
  if (stock === 0) tag = <span className="bg-white px-2.5 py-1.5">Sold out</span>
  else if (onSale)
    tag = (
      <span className="bg-accent px-2.5 py-1.5 text-white">
        −{Math.round((1 - product.price / product.compare_at_price) * 100)}%
      </span>
    )
  else if (product.is_new) tag = <span className="bg-white px-2.5 py-1.5">New</span>

  return (
    <Reveal className="relative" delay={(index % 4) * 90}>
      <Link to={`/product/${product.slug}`} className="group flex flex-col gap-3">
        <div className="relative aspect-[3/4] overflow-hidden bg-stone">
          <ImageSlot src={imgs[0]?.url} alt={product.name} className={`transition-transform duration-700 ease-out group-hover:scale-[1.04] ${stock === 0 ? 'opacity-60' : ''}`} />
          {imgs[1] && (
            <img src={imgs[1].url} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
          )}
          {stock > 0 && (
            <span className="absolute inset-x-3 bottom-3 translate-y-3 bg-paper/95 py-2.5 text-center text-[11px] font-semibold uppercase tracking-[0.12em] opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
              View sizes
            </span>
          )}
        </div>
        <div>
          <div className="text-[15px] font-semibold group-hover:text-accent">{product.name}</div>
          <div className="mt-1.5 flex justify-between gap-3 text-sm">
            <span className="text-muted">
              {low ? <span className="font-semibold text-accent">Low stock</span> : colours.length > 2 ? `${colours.length} colours` : colours.map((c) => c.name).join(', ')}
            </span>
            {onSale ? (
              <span>
                <s className="text-muted">{naira(product.compare_at_price)}</s>{' '}
                <b className="text-accent">{naira(product.price)}</b>
              </span>
            ) : (
              <span className="font-semibold">{naira(product.price)}</span>
            )}
          </div>
        </div>
      </Link>
      {tag && <div className="absolute left-3 top-3 text-[11px] font-semibold uppercase tracking-[0.1em]">{tag}</div>}
      <HeartButton productId={product.id} className="absolute right-3 top-3 transition-transform hover:scale-110" />
    </Reveal>
  )
}

export function CardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="aspect-[3/4] bg-stone" />
      <div className="mt-3 h-4 w-2/3 bg-stone" />
      <div className="mt-2 h-4 w-1/3 bg-stone" />
    </div>
  )
}
