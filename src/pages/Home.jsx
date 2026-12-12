import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ProductCard, { CardSkeleton, ImageSlot } from '../components/ProductCard'
import { fetchProducts, fetchSetting } from '../lib/api'
import { supabase } from '../lib/supabase'

const CATEGORIES = [
  { label: 'Women', to: '/shop?gender=women' },
  { label: 'Men', to: '/shop?gender=men' },
  { label: 'Footwear', to: '/shop?category=footwear' },
  { label: 'Accessories', to: '/shop?category=accessories' },
]

export default function Home() {
  const [products, setProducts] = useState(null)
  const [banner, setBanner] = useState(null)
  const [promo, setPromo] = useState(null)

  useEffect(() => {
    fetchProducts().then(setProducts).catch(() => setProducts([]))
    fetchSetting('promo_strip').then(setPromo)
    // Row Level Security only returns banners that are published and in date
    supabase
      .from('banners')
      .select('*')
      .order('sort_order')
      .limit(1)
      .then(({ data }) => setBanner(data?.[0] || null))
  }, [])

  const newIn = (products || []).filter((p) => p.is_new).slice(0, 4)
  const list = newIn.length ? newIn : (products || []).slice(0, 4)

  const hero = {
    kicker: banner?.kicker || 'The Winter 26 collection',
    headline: banner?.headline || 'Quiet Hours',
    subtext: banner?.subtext || 'Heavy knits, soft tailoring and leather that softens with you. Built for long days and later nights.',
    button: banner?.button_text || 'Shop the collection',
    link: banner?.button_link || '/shop',
    image: banner?.image_url || null,
  }

  return (
    <>
      <section className="relative h-[560px] overflow-hidden md:h-[720px]">
        <div className="absolute inset-0">
          <ImageSlot src={hero.image} alt="" dark label="" />
        </div>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/50 to-transparent pb-14 pt-32 md:pb-16">
          <div className="wrap text-white">
            <div className="kicker">{hero.kicker}</div>
            <h1 className="display mt-3.5 mb-4 max-w-3xl text-[56px] font-black leading-[0.9] md:text-[128px]">{hero.headline}</h1>
            <p className="mb-7 max-w-md text-[17px] leading-normal text-[#EDEAE5]">{hero.subtext}</p>
            <div className="flex flex-wrap gap-3">
              <Link to={hero.link} className="btn bg-white text-ink hover:text-white">{hero.button}</Link>
              <Link to="/shop?new=1" className="btn-ghost border-white text-white hover:bg-white hover:text-ink">New in</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap pt-20 md:pt-[88px]">
        <h2 className="display mb-7 text-3xl md:text-4xl">Shop by category</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
          {CATEGORIES.map((c) => (
            <Link key={c.label} to={c.to} className="group flex flex-col gap-3.5">
              <div className="aspect-[4/5] overflow-hidden">
                <ImageSlot alt={c.label} label={c.label} className="transition-transform duration-500 group-hover:scale-[1.03]" />
              </div>
              <span className="kicker group-hover:text-accent">{c.label} →</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="wrap pt-24">
        <div className="mb-7 flex items-end justify-between gap-4">
          <h2 className="display text-3xl md:text-4xl">New in</h2>
          <Link to="/shop?new=1" className="kicker border-b border-ink pb-1">View all</Link>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-6">
          {products === null
            ? Array.from({ length: 4 }, (_, i) => <CardSkeleton key={i} />)
            : list.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
        {products?.length === 0 && (
          <p className="text-muted">No products yet. Add some from the admin dashboard.</p>
        )}
      </section>

      <section className="wrap pt-28">
        <div className="flex flex-wrap items-center gap-12">
          <div className="aspect-[5/4] flex-1 basis-[520px]">
            <ImageSlot alt="Soft tailoring" label="Editorial image" />
          </div>
          <div className="max-w-[520px] flex-1 basis-[360px]">
            <div className="kicker text-accent">The edit</div>
            <h2 className="display mt-3.5 mb-4 text-5xl leading-[0.95] md:text-[56px]">Soft<br />tailoring</h2>
            <p className="mb-7 text-[17px] leading-relaxed text-body">
              Unlined blazers, relaxed trousers and shirts cut to move. Pieces that work for the office on Friday and dinner on Saturday.
            </p>
            <Link to="/shop" className="btn">Shop the edit</Link>
          </div>
        </div>
      </section>

      {promo?.enabled && (
        <section className="mt-28 bg-ink text-white">
          <div className="wrap flex flex-wrap items-center justify-between gap-5 py-10">
            <div className="display text-2xl md:text-[32px]">{promo.message}</div>
            {promo.code && (
              <div className="flex flex-wrap items-center gap-4">
                <span className="text-[15px] text-[#CFCAC2]">Use code at checkout</span>
                <span className="display border border-dashed border-white px-5 py-3 text-xl tracking-[0.2em]">{promo.code}</span>
              </div>
            )}
          </div>
        </section>
      )}

      <section className="wrap grid gap-8 pt-20 sm:grid-cols-3">
        <div><div className="kicker">Delivery nationwide</div><p className="mt-2.5 text-[15px] leading-relaxed text-body">Fast delivery across Nigeria, free on orders over ₦100,000.</p></div>
        <div><div className="kicker">Pay securely</div><p className="mt-2.5 text-[15px] leading-relaxed text-body">Card, bank transfer and USSD through Paystack.</p></div>
        <div><div className="kicker">Track every order</div><p className="mt-2.5 text-[15px] leading-relaxed text-body">Follow your order from processing to your door.</p></div>
      </section>
    </>
  )
}
