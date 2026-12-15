import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useWishlist } from '../context/WishlistContext'
import { colourList, naira, totalStock } from '../lib/store'
import Icon from './Icon'
import Reveal from './Reveal'

// Shown where a photo has not been uploaded yet
export function ImageSlot({ src, alt, label = 'Photo', className = '', dark = false }) {
  const [failed, setFailed] = useState(false)
  if (src && !failed)
    return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={`h-full w-full object-cover ${className}`} />
  return (
    <div
      className={`flex h-full w-full items-center justify-center text-[10px] uppercase tracking-[0.16em] ${dark ? 'bg-[#2B2420] text-[#7E746A]' : 'bg-stone text-[#9A9086]'} ${className}`}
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
      className={`flex h-10 w-10 items-center justify-center rounded-full bg-cream/95 text-ink backdrop-blur transition-transform active:scale-90 ${saved ? 'text-accent' : ''} ${className}`}
    >
      <Icon name="heart" size={18} fill={saved ? 'currentColor' : 'none'} />
    </button>
  )
}

export default function ProductCard({ product, index = 0, className = '' }) {
  const imgs = [...(product.images || [])].sort((a, b) => a.sort_order - b.sort_order)
  const colours = colourList(product.variants)
  const stock = totalStock(product.variants)
  const onSale = product.compare_at_price && product.compare_at_price > product.price
  const inStock = (product.variants || []).filter((v) => v.stock > 0)
  const lowest = inStock.length ? Math.min(...inStock.map((v) => v.stock)) : 0
  const low = stock > 0 && lowest <= (product.low_stock_threshold ?? 3)

  let tag = null
  if (stock === 0) tag = <span className="pill bg-cream text-ink">Sold out</span>
  else if (onSale) tag = <span className="pill bg-accent text-cream">−{Math.round((1 - product.price / product.compare_at_price) * 100)}%</span>
  else if (product.is_new) tag = <span className="pill bg-ink text-cream">New</span>

  return (
    <Reveal className={`relative ${className}`} delay={(index % 4) * 80}>
      <Link to={`/product/${product.slug}`} className="group flex flex-col">
        <div className="relative aspect-[3/4] overflow-hidden rounded-[20px] bg-stone">
          <ImageSlot src={imgs[0]?.url} alt={product.name} className={`transition-transform duration-[900ms] ease-out group-hover:scale-[1.04] ${stock === 0 ? 'opacity-60' : ''}`} />
          {imgs[1] && (
            <img src={imgs[1].url} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-700 group-hover:opacity-100" />
          )}
          {low && !onSale && (
            <span className="pill absolute bottom-3 left-3 bg-cream/95 text-accent">Only {lowest} left</span>
          )}
        </div>
        <div className="mt-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate text-[15px] font-medium group-hover:text-accent">{product.name}</div>
            <div className="mt-1.5 flex items-center gap-1.5">
              {colours.slice(0, 4).map((c) => (
                <span key={c.name} title={c.name} className="h-2.5 w-2.5 rounded-full ring-1 ring-black/10" style={{ background: c.hex }} />
              ))}
              {colours.length > 4 && <span className="text-[11px] text-muted">+{colours.length - 4}</span>}
            </div>
          </div>
          <div className="num shrink-0 text-right text-[14px]">
            {onSale ? (
              <>
                <div className="text-accent">{naira(product.price)}</div>
                <s className="text-[12px] text-muted">{naira(product.compare_at_price)}</s>
              </>
            ) : (
              naira(product.price)
            )}
          </div>
        </div>
      </Link>
      {tag && <div className="absolute left-3 top-3">{tag}</div>}
      <HeartButton productId={product.id} className="absolute right-2.5 top-2.5" />
    </Reveal>
  )
}

export function CardSkeleton({ className = '' }) {
  return (
    <div className={`animate-pulse ${className}`}>
      <div className="aspect-[3/4] rounded-[20px] bg-stone" />
      <div className="mt-3 h-4 w-2/3 rounded bg-stone" />
      <div className="mt-2 h-3 w-1/3 rounded bg-stone" />
    </div>
  )
}
