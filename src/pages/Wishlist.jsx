import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ProductCard, { CardSkeleton } from '../components/ProductCard'
import { useAuth } from '../context/AuthContext'
import { useWishlist } from '../context/WishlistContext'
import { fetchProducts } from '../lib/api'

export default function Wishlist() {
  const { user, loading } = useAuth()
  const wishlist = useWishlist()
  const [products, setProducts] = useState(null)

  useEffect(() => {
    fetchProducts().then(setProducts).catch(() => setProducts([]))
  }, [])

  if (!loading && !user) {
    return (
      <div className="wrap py-20 text-center">
        <h1 className="display text-5xl">Wishlist</h1>
        <p className="mt-3 text-muted">Sign in to save pieces and come back to them on any device.</p>
        <Link to="/signin?next=/wishlist" className="btn mt-7">Sign in</Link>
      </div>
    )
  }

  const saved = (products || []).filter((p) => wishlist.has(p.id))

  return (
    <div className="wrap pb-10 pt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-5xl md:text-[56px]">Wishlist</h1>
          <div className="mt-2 text-[15px] text-muted">{saved.length} saved {saved.length === 1 ? 'piece' : 'pieces'}</div>
        </div>
        <Link to="/shop" className="text-sm underline">Keep browsing</Link>
      </div>
      <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
        {products === null
          ? Array.from({ length: 4 }, (_, i) => <CardSkeleton key={i} />)
          : saved.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
      </div>
      {products && saved.length === 0 && (
        <p className="py-10 text-muted">Nothing saved yet. Tap the heart on any piece to keep it here.</p>
      )}
    </div>
  )
}
