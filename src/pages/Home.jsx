import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ProductCard, { CardSkeleton, ImageSlot } from '../components/ProductCard'
import Reveal from '../components/Reveal'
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

  const all = products || []
  const newIn = all.filter((p) => p.is_new).slice(0, 4)
  const newList = newIn.length ? newIn : all.slice(0, 4)
  const featured = all.filter((p) => p.is_featured).slice(0, 4)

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
      <section className="relative h-[600px] overflow-hidden bg-[#2A2724] md:h-[calc(100vh-110px)] md:min-h-[640px] md:max-h-[860px]">
        <div className="slowzoom absolute inset-0">
          {hero.image ? (
            <img src={hero.image} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full bg-[radial-gradient(ellipse_at_70%_30%,#4A433D_0%,#2A2724_55%,#1A1816_100%)]" />
          )}
        </div>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent pb-14 pt-40 md:pb-20">
          <div className="wrap text-white">
            <div className="kicker rise" style={{ animationDelay: '200ms' }}>{hero.kicker}</div>
            <h1 className="display rise mb-5 mt-4 max-w-4xl text-[60px] font-black leading-[0.88] md:text-[clamp(96px,11vw,160px)]" style={{ animationDelay: '350ms' }}>
              {hero.headline}
            </h1>
            <p className="rise mb-8 max-w-md text-[17px] leading-normal text-[#EDEAE5]" style={{ animationDelay: '500ms' }}>{hero.subtext}</p>
            <div className="rise flex flex-wrap gap-3" style={{ animationDelay: '650ms' }}>
              <Link to={hero.link} className="btn bg-white text-ink hover:text-white">{hero.button}</Link>
              <Link to="/shop?new=1" className="btn-ghost border-white text-white hover:bg-white hover:text-ink">New in</Link>
            </div>
          </div>
        </div>
        <div className="rise absolute bottom-8 right-10 hidden items-center gap-3 text-xs uppercase tracking-[0.14em] text-white/70 md:flex" style={{ animationDelay: '900ms' }}>
          Scroll <span className="block h-px w-10 bg-white/50" />
        </div>
      </section>

      {promo?.enabled && (
        <section className="overflow-hidden bg-accent py-3.5 text-white">
          <div className="marquee flex w-max gap-10 whitespace-nowrap text-[13px] font-semibold uppercase tracking-[0.16em]">
            {Array.from({ length: 2 }, (_, k) => (
              <div key={k} className="flex gap-10" aria-hidden={k === 1}>
                {Array.from({ length: 4 }, (_, i) => (
                  <span key={i}>{promo.message}{promo.code ? ` Use code ${promo.code}` : ''} <span className="ml-10 opacity-60">✦</span></span>
                ))}
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="wrap pt-20 md:pt-28">
        <Reveal className="mb-8 flex items-end justify-between gap-4">
          <h2 className="display text-3xl md:text-5xl">Shop by category</h2>
        </Reveal>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
          {CATEGORIES.map((c, i) => (
            <Reveal key={c.label} delay={i * 90}>
              <Link to={c.to} className="group relative block aspect-[4/5] overflow-hidden">
                <ImageSlot alt={c.label} label="" className="transition-transform duration-700 group-hover:scale-[1.05]" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" />
                <div className="absolute inset-x-4 bottom-4 flex items-center justify-between text-white">
                  <span className="display text-xl md:text-2xl">{c.label}</span>
                  <span className="transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true">→</span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="wrap pt-24 md:pt-32">
        <Reveal className="mb-8 flex items-end justify-between gap-4">
          <h2 className="display text-3xl md:text-5xl">New in</h2>
          <Link to="/shop?new=1" className="kicker border-b border-ink pb-1 hover:text-accent">View all</Link>
        </Reveal>
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-6">
          {products === null
            ? Array.from({ length: 4 }, (_, i) => <CardSkeleton key={i} />)
            : newList.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
        </div>
        {products?.length === 0 && <p className="text-muted">No products yet. Add some from the admin dashboard.</p>}
      </section>

      <section className="mt-28 bg-[#EFEDE9] md:mt-36">
        <div className="wrap flex flex-wrap items-center gap-12 py-16 md:py-24">
          <Reveal className="aspect-[5/4] flex-1 basis-[520px] overflow-hidden">
            <ImageSlot alt="Soft tailoring" label="Editorial image" />
          </Reveal>
          <Reveal className="max-w-[520px] flex-1 basis-[360px]" delay={150}>
            <div className="kicker text-accent">The edit</div>
            <h2 className="display mb-5 mt-4 text-5xl leading-[0.92] md:text-7xl">Soft<br />tailoring</h2>
            <p className="mb-8 text-[17px] leading-relaxed text-body">
              Unlined blazers, relaxed trousers and shirts cut to move. Pieces that work for the office on Friday and dinner on Saturday.
            </p>
            <Link to="/shop" className="btn">Shop the edit</Link>
          </Reveal>
        </div>
      </section>

      {featured.length > 0 && (
        <section className="wrap pt-24 md:pt-32">
          <Reveal className="mb-8 flex items-end justify-between gap-4">
            <h2 className="display text-3xl md:text-5xl">Most wanted</h2>
            <Link to="/shop" className="kicker border-b border-ink pb-1 hover:text-accent">Shop all</Link>
          </Reveal>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-6">
            {featured.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
          </div>
        </section>
      )}

      <section className="wrap grid gap-10 pt-24 sm:grid-cols-3">
        {[
          ['Delivery nationwide', 'Fast delivery across Nigeria, free on orders over ₦100,000.'],
          ['Pay securely', 'Card, bank transfer and USSD through Paystack.'],
          ['Track every order', 'Follow your order from processing to your door.'],
        ].map(([t, d], i) => (
          <Reveal key={t} delay={i * 100} className="border-t border-ink pt-5">
            <div className="kicker">{t}</div>
            <p className="mt-2.5 text-[15px] leading-relaxed text-body">{d}</p>
          </Reveal>
        ))}
      </section>
    </>
  )
}
