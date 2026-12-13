import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { FREE_DELIVERY_OVER, naira } from '../lib/store'
import { ImageSlot } from './ProductCard'

// Slides in from the right when something is added to the bag
export default function BagDrawer() {
  const cart = useCart()
  const open = cart.drawerOpen

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && cart.closeDrawer()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!open) return null
  const left = FREE_DELIVERY_OVER - cart.subtotal
  const progress = Math.min(cart.subtotal / FREE_DELIVERY_OVER, 1) * 100

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Your bag">
      <button className="page absolute inset-0 h-full w-full bg-ink/40 backdrop-blur-[2px]" aria-label="Close bag" onClick={cart.closeDrawer} />
      <aside className="drawer absolute right-0 top-0 flex h-full w-full max-w-[440px] flex-col bg-paper shadow-2xl sm:rounded-l-[28px]">
        <div className="flex items-center justify-between border-b border-line px-6 py-5">
          <h2 className="display text-xl">Your bag ({cart.count})</h2>
          <button onClick={cart.closeDrawer} aria-label="Close bag" className="flex h-11 w-11 items-center justify-center rounded-full bg-cream">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>

        <div className="border-b border-line px-6 py-4 text-sm">
          {left > 0 ? <>Add <b>{naira(left)}</b> more for free delivery</> : <>You have <b>free delivery</b></>}
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-1.5 rounded-full bg-accent transition-all duration-700" style={{ width: `${progress}%` }} /></div>
        </div>

        <div className="flex-1 overflow-y-auto px-6">
          {cart.items.map((i, n) => (
            <div key={i.variantId} className="rise flex gap-4 border-b border-line py-5" style={{ animationDelay: `${n * 60}ms` }}>
              <div className="h-[104px] w-[78px] flex-none overflow-hidden rounded-xl"><ImageSlot src={i.image} alt={i.name} label="Photo" /></div>
              <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
                <div className="flex justify-between gap-3"><b className="font-medium">{i.name}</b><span className="num">{naira(i.price * i.quantity)}</span></div>
                <div className="text-muted">{i.colour} · {i.size} · Qty {i.quantity}</div>
                <button onClick={() => cart.remove(i.variantId)} className="mt-auto self-start text-[13px] underline">Remove</button>
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-line px-6 py-5">
          <div className="mb-4 flex justify-between text-[15px]"><span>Subtotal</span><b>{naira(cart.subtotal)}</b></div>
          <div className="grid grid-cols-2 gap-2.5">
            <Link to="/bag" onClick={cart.closeDrawer} className="btn-ghost">View bag</Link>
            <Link to="/checkout" onClick={cart.closeDrawer} className="btn-accent">Checkout</Link>
          </div>
        </div>
      </aside>
    </div>
  )
}
