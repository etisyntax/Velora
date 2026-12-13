import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Icon from '../components/Icon'
import { supabase } from '../lib/supabase'
import { naira } from '../lib/store'
import { STAGES, STAGE_LABEL } from '../lib/orders'

export default function OrderConfirmed() {
  const { number } = useParams()
  const [order, setOrder] = useState(undefined)

  useEffect(() => {
    // Row Level Security means customers can only open their own orders
    supabase
      .from('orders')
      .select('*, items:order_items(*)')
      .eq('order_number', number)
      .maybeSingle()
      .then(({ data }) => setOrder(data))
  }, [number])

  if (order === undefined) return <div className="wrap py-24 text-muted">Loading…</div>
  if (!order) {
    return (
      <div className="wrap py-24">
        <h1 className="display text-4xl">Order not found</h1>
        <Link to="/account" className="btn mt-7">Go to my orders</Link>
      </div>
    )
  }

  const first = order.shipping_name.split(' ')[0]
  const current = STAGES.indexOf(order.status)

  return (
    <div className="wrap max-w-3xl pb-10 pt-10 md:pt-16">
      <div className="rise flex h-16 w-16 items-center justify-center rounded-full bg-accent text-cream"><Icon name="check" size={30} stroke={2.2} /></div>
      <div className="kicker rise mt-7 text-muted" style={{ animationDelay: '100ms' }}>Order {order.order_number}</div>
      <h1 className="display rise mt-3 text-[48px] leading-[0.9] md:text-[72px]" style={{ animationDelay: '180ms' }}>Thank you, {first}</h1>
      <p className="rise mt-5 max-w-xl text-[17px] leading-relaxed text-body" style={{ animationDelay: '260ms' }}>
        Your payment went through and your order is in. A receipt is on its way to {order.email}, and you can follow every step from your account.
      </p>

      <div className="rise mt-10 rounded-[28px] bg-cream p-5 md:p-8" style={{ animationDelay: '340ms' }}>
        <div className="kicker mb-6 text-muted">Order status</div>
        <ol className="grid grid-cols-5 gap-1">
          {STAGES.map((s, i) => (
            <li key={s} className="flex flex-col items-center gap-2 text-center">
              <span className={`h-2 w-full rounded-full ${i <= current ? 'bg-accent' : 'bg-line'}`} />
              <span className={`text-[11px] font-medium md:text-xs ${i <= current ? '' : 'text-muted'}`}>{STAGE_LABEL[s]}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="rounded-[28px] bg-cream p-5 text-[15px] leading-relaxed md:p-8">
          <div className="kicker mb-3 text-muted">Delivering to</div>
          {order.shipping_name}<br />{order.shipping_address}<br />{order.shipping_city}, {order.shipping_state}
          <div className="mt-3 text-sm text-muted">{order.delivery_method === 'express' ? 'Express, next working day' : 'Standard, 2 to 4 working days'}</div>
        </div>
        <div className="rounded-[28px] bg-cream p-5 md:p-8">
          <div className="kicker mb-3 text-muted">Summary</div>
          <div className="flex flex-col gap-2 text-sm">
            {order.items.map((i) => (
              <div key={i.id} className="flex justify-between gap-3"><span>{i.product_name} · {i.colour} {i.size} × {i.quantity}</span><span className="num">{naira(i.unit_price * i.quantity)}</span></div>
            ))}
            <div className="mt-2 flex justify-between border-t border-line pt-3 font-semibold"><span>Paid</span><span className="num">{naira(order.total)}</span></div>
          </div>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/account" className="btn">Track this order<Icon name="arrow" size={16} /></Link>
        <Link to="/shop" className="btn-ghost">Keep shopping</Link>
      </div>
    </div>
  )
}
