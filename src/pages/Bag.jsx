import { useEffect, useState } from 'react'
import useLock from '../lib/useLock'
import { Link } from 'react-router-dom'
import { ImageSlot } from '../components/ProductCard'
import { useCart } from '../context/CartContext'
import { checkDiscount, fetchVariantStock } from '../lib/api'
import { deliveryFee, FREE_DELIVERY_OVER, naira } from '../lib/store'

export default function Bag() {
  const cart = useCart()
  const [codeInput, setCodeInput] = useState(cart.code?.code || '')
  const [codeMsg, setCodeMsg] = useState(null)
  const [checking, setChecking] = useState(false)
  const lock = useLock()

  // Get the latest stock for everything in the bag
  useEffect(() => {
    const ids = cart.items.map((i) => i.variantId)
    if (ids.length) fetchVariantStock(ids).then(cart.syncStock).catch(() => {})
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Re-check an applied code when the subtotal changes
  useEffect(() => {
    if (!cart.code) return
    checkDiscount(cart.code.code, cart.subtotal)
      .then((r) => {
        if (!r?.valid) {
          cart.setCode(null)
          setCodeMsg({ ok: false, text: r?.message || 'That code no longer applies' })
        } else if (r.discount_amount !== cart.code.discount_amount) {
          cart.setCode(r)
        }
      })
      .catch(() => {})
  }, [cart.subtotal]) // eslint-disable-line react-hooks/exhaustive-deps

  async function apply(e) {
    e.preventDefault()
    if (!codeInput.trim()) return
    setChecking(true)
    setCodeMsg(null)
    try {
      const r = await checkDiscount(codeInput.trim(), cart.subtotal)
      if (r?.valid) {
        cart.setCode(r)
        setCodeMsg({ ok: true, text: r.message })
      } else {
        cart.setCode(null)
        setCodeMsg({ ok: false, text: r?.message || 'That code is not valid or has expired' })
      }
    } catch {
      setCodeMsg({ ok: false, text: 'Could not check that code. Please try again.' })
    }
    setChecking(false)
  }

  if (cart.items.length === 0) {
    return (
      <div className="wrap py-20 text-center">
        <h1 className="display text-5xl">Your bag is empty</h1>
        <p className="mt-3 text-muted">Find something you love and it will wait here for you.</p>
        <Link to="/shop" className="btn mt-7">Start shopping</Link>
      </div>
    )
  }

  const discount = cart.code?.discount_amount || 0
  const shipping = deliveryFee(cart.subtotal, 'standard', cart.code?.free_shipping)
  const total = Math.max(cart.subtotal - discount, 0) + shipping
  const soldOut = cart.items.some((i) => i.stock === 0)

  return (
    <div className="wrap pb-10 pt-12">
      <h1 className="display text-[44px] md:text-[64px]">Your bag</h1>
      <div className="mt-2 text-[15px] text-muted">{cart.count} {cart.count === 1 ? 'item' : 'items'}</div>

      <div className="mt-9 flex flex-wrap items-start gap-14">
        <div className="min-w-0 flex-[999_1_560px]">
          <div className="mb-2 rounded-2xl bg-cream px-5 py-4 text-sm">
            {cart.subtotal >= FREE_DELIVERY_OVER
              ? <>You qualify for <b>free delivery</b>.</>
              : <>Spend <b>{naira(FREE_DELIVERY_OVER - cart.subtotal)}</b> more for free delivery.</>}
          </div>

          {cart.items.map((i) => (
            <div key={i.variantId} className="flex gap-5 border-b border-line py-7 md:gap-6">
              <Link to={`/product/${i.slug}`} className="h-[150px] w-[112px] flex-none overflow-hidden rounded-2xl md:h-[176px] md:w-[132px]">
                <ImageSlot src={i.image} alt={i.name} label="Photo" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
                  <Link to={`/product/${i.slug}`} className="text-[17px] font-semibold hover:text-accent">{i.name}</Link>
                  <span className="num text-[16px]">{naira(i.price * i.quantity)}</span>
                </div>
                <div className="text-sm text-muted">Colour: {i.colour} · Size: {i.size}</div>
                {i.stock === 0 ? (
                  <div className="text-[13px] font-semibold text-accent">Sold out, please remove to continue</div>
                ) : i.stock <= 3 ? (
                  <div className="text-[13px] font-semibold text-accent">Only {i.stock} left</div>
                ) : (
                  <div className="text-[13px] font-semibold text-ok">In stock</div>
                )}
                <div className="mt-auto flex flex-wrap items-center gap-5 pt-3">
                  <div className="inline-flex h-11 items-center rounded-full border border-line bg-cream">
                    <button className="h-full w-11 text-lg" aria-label="Decrease quantity" onClick={() => cart.setQuantity(i.variantId, i.quantity - 1)}>−</button>
                    <span className="w-9 text-center text-[15px]" aria-live="polite">{i.quantity}</span>
                    <button className="h-full w-11 text-lg disabled:text-field" aria-label="Increase quantity" disabled={i.quantity >= i.stock} onClick={() => cart.setQuantity(i.variantId, i.quantity + 1)}>+</button>
                  </div>
                  <button className="text-sm underline" onClick={() => cart.remove(i.variantId)}>Remove</button>
                </div>
              </div>
            </div>
          ))}
          <Link to="/shop" className="mt-6 inline-block text-sm underline">Continue shopping</Link>
        </div>

        <aside className="w-full max-w-[440px] flex-1 basis-[360px] rounded-[28px] bg-cream p-6 md:p-8 lg:sticky lg:top-24">
          <h2 className="display mb-5 text-2xl">Order summary</h2>
          <form onSubmit={lock(apply)}>
            <label htmlFor="promo" className="kicker mb-2.5 block">Promo code</label>
            <div className="flex">
              <input id="promo" value={codeInput} onChange={(e) => setCodeInput(e.target.value)} placeholder="Enter code" className="field min-w-0 flex-1 rounded-r-none border-r-0 uppercase" />
              <button className="btn min-h-12 rounded-l-none px-5" disabled={checking}>{checking ? '…' : 'Apply'}</button>
            </div>
          </form>
          <div className="mt-2 min-h-5 text-[13px]" aria-live="polite">
            {codeMsg && <span className={`font-semibold ${codeMsg.ok ? 'text-ok' : 'text-accent'}`}>{codeMsg.text}</span>}
          </div>

          <div className="mt-4 border-t border-line pt-3 text-[15px]">
            <div className="flex justify-between py-2"><span>Subtotal</span><span>{naira(cart.subtotal)}</span></div>
            {cart.code && (
              <div className="flex justify-between py-2 text-ok">
                <span>Discount ({cart.code.code})</span>
                <span>{discount ? `−${naira(discount)}` : 'Free delivery'}</span>
              </div>
            )}
            <div className="flex justify-between py-2"><span>Delivery</span><span>{shipping ? naira(shipping) : 'Free'}</span></div>
          </div>
          <div className="mt-3 flex items-baseline justify-between border-t border-ink pt-4">
            <span className="kicker">Total</span>
            <span className="num text-2xl">{naira(total)}</span>
          </div>
          {soldOut ? (
            <button className="btn mt-6 min-h-14 w-full" disabled>Remove sold out items</button>
          ) : (
            <Link to="/checkout" className="btn-accent mt-6 min-h-14 w-full">Checkout</Link>
          )}
          <div className="mt-4 text-center text-[13px] text-muted">Secure payment with Paystack</div>
        </aside>
      </div>
    </div>
  )
}
