import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { naira } from '../lib/store'

// Placeholder until stage 2, where checkout, order creation and
// Paystack payment verification are built together.
export default function Checkout() {
  const cart = useCart()
  return (
    <div className="wrap max-w-2xl py-20">
      <div className="kicker text-accent">Coming in the next build stage</div>
      <h1 className="display mt-3 text-5xl">Checkout</h1>
      <p className="mt-4 text-[17px] leading-relaxed text-body">
        Delivery details, Paystack payment and order confirmation are being connected. Your bag of {cart.count}{' '}
        {cart.count === 1 ? 'item' : 'items'} ({naira(cart.subtotal)}) is saved.
      </p>
      <Link to="/bag" className="btn-ghost mt-8">Back to bag</Link>
    </div>
  )
}
