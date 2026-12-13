import { useEffect, useState } from 'react'
import useLock from '../lib/useLock'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import Icon from '../components/Icon'
import { ImageSlot } from '../components/ProductCard'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { supabase } from '../lib/supabase'
import { IS_TEST_MODE, payWithPaystack } from '../lib/paystack'
import { deliveryFee, EXPRESS_DELIVERY_FEE, naira } from '../lib/store'

const STATES = ['Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara']

export default function Checkout() {
  const { user, profile, ready } = useAuth()
  const cart = useCart()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '', city: '', state: 'FCT' })
  const [delivery, setDelivery] = useState('standard')
  const [step, setStep] = useState('idle') // idle, creating, paying, verifying
  const [msg, setMsg] = useState(null)
  const lock = useLock()

  // Fill in what we already know about the customer
  useEffect(() => {
    if (!user) return
    setForm((f) => ({
      ...f,
      email: f.email || user.email || '',
      name: f.name || profile?.full_name || user.user_metadata?.full_name || '',
      phone: f.phone || profile?.phone || '',
    }))
  }, [user, profile])

  if (!ready) return <div className="wrap py-24 text-muted">Loading…</div>
  if (!user) return <Navigate to="/signin?next=/checkout" replace />
  if (cart.items.length === 0 && step === 'idle') {
    return (
      <div className="wrap py-20 text-center">
        <h1 className="display text-5xl">Your bag is empty</h1>
        <Link to="/shop" className="btn mt-7">Start shopping</Link>
      </div>
    )
  }

  const discount = cart.code?.discount_amount || 0
  const shipping = deliveryFee(cart.subtotal, delivery, cart.code?.free_shipping)
  const total = Math.max(cart.subtotal - discount, 0) + shipping
  const busy = step !== 'idle'
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function pay(e) {
    e.preventDefault()
    setMsg(null)
    setStep('creating')

    // 1. The database checks prices and stock, then holds the items
    const { data: order, error } = await supabase.rpc('place_order', {
      p_items: cart.items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity })),
      p_shipping: form,
      p_delivery: delivery,
      p_code: cart.code?.code || null,
    })
    if (error) {
      setStep('idle')
      return setMsg({ ok: false, text: error.message })
    }

    // 2. Paystack takes the payment
    setStep('paying')
    let result
    try {
      result = await payWithPaystack({ email: order.email, amount: Number(order.total), reference: order.reference, orderNumber: order.order_number })
    } catch (err) {
      result = { status: 'error', message: err.message }
    }

    if (result.status !== 'success') {
      await supabase.rpc('cancel_pending_order', { p_order: order.id })
      setStep('idle')
      return setMsg({ ok: false, text: result.status === 'cancelled' ? 'Payment cancelled. Your bag is still here whenever you are ready.' : result.message })
    }

    // 3. Our server confirms with Paystack before the order counts as paid
    setStep('verifying')
    const { data: check, error: verifyError } = await supabase.functions.invoke('verify-payment', { body: { reference: result.reference } })
    if (verifyError || !check?.ok) {
      setStep('idle')
      return setMsg({ ok: false, text: check?.message || 'We could not confirm your payment yet. If you were charged, contact us with order ' + order.order_number + '.' })
    }

    cart.clear()
    navigate(`/order/${order.order_number}`, { replace: true })
  }

  const label = { creating: 'Checking your bag…', paying: 'Waiting for payment…', verifying: 'Confirming payment…' }[step]

  return (
    <div className="wrap pb-10 pt-8 md:pt-12">
      <Link to="/bag" className="inline-flex items-center gap-2 text-sm"><Icon name="back" size={16} />Back to bag</Link>
      <h1 className="display mt-4 text-[44px] leading-none md:text-[64px]">Checkout</h1>

      <div className="mt-8 flex flex-wrap items-start gap-6 lg:gap-10">
        <form id="checkout" onSubmit={lock(pay)} className="flex min-w-0 flex-[999_1_560px] flex-col gap-4">
          <section className="rounded-[28px] bg-cream p-5 md:p-8">
            <h2 className="font-display text-xl font-extrabold">Contact</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="label">Full name<input className="field font-normal" required value={form.name} onChange={set('name')} autoComplete="name" /></label>
              <label className="label">Phone number<input className="field font-normal" required type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" placeholder="0803 000 0000" /></label>
              <label className="label sm:col-span-2">Email for your receipt<input className="field font-normal" required type="email" value={form.email} onChange={set('email')} autoComplete="email" /></label>
            </div>
          </section>

          <section className="rounded-[28px] bg-cream p-5 md:p-8">
            <h2 className="font-display text-xl font-extrabold">Delivery address</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="label sm:col-span-2">Street address<input className="field font-normal" required value={form.address} onChange={set('address')} autoComplete="street-address" placeholder="House number and street" /></label>
              <label className="label">City<input className="field font-normal" required value={form.city} onChange={set('city')} autoComplete="address-level2" /></label>
              <label className="label">State
                <select className="field font-normal" value={form.state} onChange={set('state')}>
                  {STATES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
            </div>
          </section>

          <section className="rounded-[28px] bg-cream p-5 md:p-8">
            <h2 className="font-display text-xl font-extrabold">Delivery method</h2>
            <div className="mt-5 flex flex-col gap-3">
              {[
                { id: 'standard', title: 'Standard', sub: '2 to 4 working days', fee: deliveryFee(cart.subtotal, 'standard', cart.code?.free_shipping) },
                { id: 'express', title: 'Express', sub: 'Next working day in Abuja and Lagos', fee: EXPRESS_DELIVERY_FEE },
              ].map((o) => (
                <label key={o.id} className={`flex cursor-pointer items-center gap-4 rounded-2xl border p-4 transition-colors ${delivery === o.id ? 'border-ink bg-white' : 'border-line hover:border-field'}`}>
                  <input type="radio" name="delivery" checked={delivery === o.id} onChange={() => setDelivery(o.id)} className="h-4 w-4 accent-[#6E1F2B]" />
                  <span className="flex-1 text-[15px]"><b className="font-semibold">{o.title}</b><br /><span className="text-[13px] text-muted">{o.sub}</span></span>
                  <span className="num text-sm">{o.fee ? naira(o.fee) : 'Free'}</span>
                </label>
              ))}
            </div>
          </section>
        </form>

        <aside className="w-full max-w-[440px] flex-1 basis-[340px] rounded-[28px] bg-cream p-5 md:p-8 lg:sticky lg:top-24">
          <h2 className="font-display text-xl font-extrabold">Your order</h2>
          <div className="mt-5 flex flex-col gap-4">
            {cart.items.map((i) => (
              <div key={i.variantId} className="flex items-center gap-3">
                <div className="relative h-[72px] w-14 flex-none overflow-hidden rounded-xl"><ImageSlot src={i.image} alt={i.name} label="" /></div>
                <div className="min-w-0 flex-1 text-sm">
                  <div className="truncate font-medium">{i.name}</div>
                  <div className="text-[13px] text-muted">{i.colour} · {i.size} · Qty {i.quantity}</div>
                </div>
                <span className="num text-sm">{naira(i.price * i.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="mt-5 border-t border-line pt-3 text-[15px]">
            <div className="flex justify-between py-1.5"><span>Subtotal</span><span className="num">{naira(cart.subtotal)}</span></div>
            {cart.code && <div className="flex justify-between py-1.5 text-ok"><span>Discount ({cart.code.code})</span><span className="num">{discount ? `−${naira(discount)}` : 'Free delivery'}</span></div>}
            <div className="flex justify-between py-1.5"><span>Delivery</span><span className="num">{shipping ? naira(shipping) : 'Free'}</span></div>
          </div>
          <div className="mt-2 flex items-baseline justify-between border-t border-ink pt-4">
            <span className="kicker">Total</span>
            <span className="num text-2xl">{naira(total)}</span>
          </div>

          {msg && <p className={`mt-4 rounded-2xl px-4 py-3 text-sm ${msg.ok ? 'bg-[#E3EFE6] text-ok' : 'bg-[#F6E2DE] text-danger'}`} role="alert">{msg.text}</p>}

          <button form="checkout" className="btn-accent mt-5 min-h-14 w-full" disabled={busy}>
            {busy ? label : <><Icon name="lock" size={16} />Pay {naira(total)}</>}
          </button>
          <p className="mt-3 text-center text-[12px] text-muted">Secure payment by Paystack. Prices and stock are checked again before you pay.</p>

          {IS_TEST_MODE && (
            <div className="mt-5 rounded-2xl border border-dashed border-brass bg-paper p-4 text-[13px] leading-relaxed">
              <div className="kicker mb-1.5 text-accent">Test mode, no real money</div>
              Card <span className="num">4084 0840 8408 4081</span>, any future expiry date, CVV <span className="num">408</span>, PIN <span className="num">0000</span>, OTP <span className="num">123456</span>.
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
