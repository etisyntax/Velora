import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon'
import ProductCard, { CardSkeleton, ImageSlot } from '../components/ProductCard'
import Reveal from '../components/Reveal'
import { fetchProducts, fetchSetting } from '../lib/api'
import { supabase } from '../lib/supabase'
import { STOCK } from '../lib/stock'

const CATEGORIES = [
  { label: 'Women', to: '/shop?gender=women' },
  { label: 'Men', to: '/shop?gender=men' },
  { label: 'Footwear', to: '/shop?category=footwear' },
  { label: 'Accessories', to: '/shop?category=accessories' },
]

function SectionHead({ title, to, link = 'See all' }) {
  return (
    <Reveal className="mb-6 flex items-end justify-between gap-4 md:mb-8">
      <h2 className="display text-[28px] leading-none md:text-5xl">{title}</h2>
      {to && (
        <Link to={to} className="group flex items-center gap-1.5 text-sm font-medium">
          {link}<Icon name="arrow" size={15} className="transition-transform group-hover:translate-x-1" />
        </Link>
      )}
    </Reveal>
  )
}

function PromoCard({ promo }) {
  const [copied, setCopied] = useState(false)
  if (!promo?.enabled) return null
  function copy() {
    navigator.clipboard?.writeText(promo.code).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }
  return (
    <section className="wrap pt-20 md:pt-28">
      <Reveal className="flex flex-wrap items-center justify-between gap-6 rounded-[28px] bg-accent px-6 py-8 text-cream md:px-12 md:py-12">
        <div className="display max-w-md text-[30px] leading-[0.95] md:text-5xl">{promo.message}</div>
        {promo.code && (
          <div className="flex w-full items-center justify-between gap-3 rounded-full bg-cream/10 p-1.5 pl-6 ring-1 ring-cream/25 md:w-auto">
            <span className="num text-lg tracking-[0.2em]">{promo.code}</span>
            <button onClick={copy} className="flex h-11 items-center gap-2 rounded-full bg-cream px-5 text-sm font-semibold text-ink">
              <Icon name={copied ? 'check' : 'copy'} size={16} />{copied ? 'Copied' : 'Copy code'}
            </button>
          </div>
        )}
      </Reveal>
    </section>
  )
}

export default function Home() {
  const [products, setProducts] = useState(null)
  const [banner, setBanner] = useState(null)
  const [promo, setPromo] = useState(null)

  useEffect(() => {
    fetchProducts().then(setProducts).catch(() => setProducts([]))
    fetchSetting('promo_strip').then(setPromo)
    // Row Level Security only returns banners that are published and in date
    supabase.from('banners').select('*').order('sort_order').limit(1).then(({ data }) => setBanner(data?.[0] || null))
  }, [])

  const all = products || []
  const newIn = all.filter((p) => p.is_new).slice(0, 8)
  const newList = newIn.length ? newIn : all.slice(0, 8)
  const featured = all.filter((p) => p.is_featured).slice(0, 4)

  const hero = {
    kicker: banner?.kicker || 'Winter 26',
    headline: banner?.headline || 'Quiet Hours',
    subtext: banner?.subtext || 'Heavy knits, soft tailoring and leather that softens with you. Built for long days and later nights.',
    button: banner?.button_text || 'Shop the collection',
    link: banner?.button_link || '/shop',
    image: banner?.image_url || STOCK.hero,
  }

  return (
    <>
      {/* Hero */}
      <section className="px-3 pt-1 md:px-6">
        <div className="relative h-[72vh] min-h-[540px] overflow-hidden rounded-[28px] bg-[#2B2420] md:h-[calc(100vh-130px)] md:max-h-[880px] md:min-h-[620px] md:rounded-[36px]">
          <div className="slowzoom absolute inset-0">
            {hero.image ? (
              <img src={hero.image} alt="" className="h-full w-full object-cover object-center md:object-[50%_12%]" />
            ) : (
              <div className="h-full w-full bg-[radial-gradient(120%_90%_at_75%_20%,#4A3D34_0%,#2B2420_55%,#1C1714_100%)]" />
            )}
          </div>
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 via-black/25 to-transparent px-5 pb-8 pt-40 md:px-14 md:pb-14">
            <div className="text-cream">
              <span className="rise pill bg-brass text-ink" style={{ animationDelay: '200ms' }}>{hero.kicker}</span>
              <h1 className="display rise mb-4 mt-4 max-w-4xl text-[56px] leading-[0.92] md:text-[clamp(88px,10vw,152px)]" style={{ animationDelay: '320ms' }}>
                {hero.headline}
              </h1>
              <div className="flex flex-wrap items-end justify-between gap-6">
                <p className="rise max-w-sm text-[15px] leading-relaxed text-[#E9E1D4] md:text-[17px]" style={{ animationDelay: '460ms' }}>{hero.subtext}</p>
                <div className="rise flex flex-wrap gap-2.5" style={{ animationDelay: '600ms' }}>
                  <Link to={hero.link} className="btn bg-cream text-ink hover:bg-brass hover:text-ink">{hero.button}<Icon name="arrow" size={16} /></Link>
                  <Link to="/shop?new=1" className="btn-ghost border-cream/60 text-cream hover:bg-cream hover:text-ink">New in</Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories: bubbles on phones, tall tiles on larger screens */}
      <section className="pt-8 md:hidden">
        <div className="no-scrollbar flex gap-4 overflow-x-auto px-4">
          {CATEGORIES.map((c, i) => (
            <Link key={c.label} to={c.to} className="rise flex w-[74px] flex-none flex-col items-center gap-2" style={{ animationDelay: `${i * 60}ms` }}>
              <div className="h-[74px] w-[74px] overflow-hidden rounded-full"><ImageSlot src={STOCK.categories[c.label]} alt={c.label} label="" /></div>
              <span className="text-[13px] font-medium">{c.label}</span>
            </Link>
          ))}
          <Link to="/shop?sale=1" className="rise flex w-[74px] flex-none flex-col items-center gap-2" style={{ animationDelay: '240ms' }}>
            <div className="flex h-[74px] w-[74px] items-center justify-center rounded-full bg-accent font-display text-[15px] font-normal text-cream">SALE</div>
            <span className="text-[13px] font-medium">Sale</span>
          </Link>
        </div>
      </section>
      <section className="wrap hidden pt-28 md:block">
        <SectionHead title="Shop by category" />
        <div className="grid grid-cols-4 gap-5">
          {CATEGORIES.map((c, i) => (
            <Reveal key={c.label} delay={i * 80}>
              <Link to={c.to} className="group relative block aspect-[4/5] overflow-hidden rounded-[24px]">
                <ImageSlot src={STOCK.categories[c.label]} alt={c.label} label="" className="transition-transform duration-700 group-hover:scale-[1.05]" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                <div className="absolute inset-x-5 bottom-5 flex items-center justify-between text-cream">
                  <span className="display text-2xl">{c.label}</span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-cream text-ink transition-transform duration-300 group-hover:-rotate-45"><Icon name="arrow" size={16} /></span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* New in: a sideways row on phones, a grid on larger screens */}
      <section className="pt-14 md:pt-28">
        <div className="wrap"><SectionHead title="New in" to="/shop?new=1" /></div>
        <div className="no-scrollbar flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 md:hidden">
          {products === null
            ? Array.from({ length: 3 }, (_, i) => <CardSkeleton key={i} className="w-[64vw] flex-none" />)
            : newList.map((p, i) => <ProductCard key={p.id} product={p} index={i} className="w-[64vw] max-w-[260px] flex-none snap-start" />)}
        </div>
        <div className="wrap hidden grid-cols-4 gap-x-5 gap-y-12 md:grid">
          {products === null
            ? Array.from({ length: 4 }, (_, i) => <CardSkeleton key={i} />)
            : newList.slice(0, 4).map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
        </div>
        {products?.length === 0 && <p className="wrap text-muted">No products yet. Add some from the admin dashboard.</p>}
      </section>

      {/* Editorial */}
      <section className="wrap pt-20 md:pt-28">
        <div className="grid overflow-hidden rounded-[28px] bg-espresso text-cream md:grid-cols-2 md:rounded-[36px]">
          <Reveal className="aspect-[4/3] md:aspect-auto md:min-h-[560px]">
            <ImageSlot src={STOCK.editorial} alt="Soft tailoring" label="Editorial image" dark />
          </Reveal>
          <Reveal className="flex min-w-0 flex-col justify-center p-7 md:p-10 lg:p-16" delay={120}>
            <div className="kicker text-brass">The edit</div>
            <h2 className="display mb-5 mt-4 text-[clamp(32px,10vw,44px)] leading-[0.9] [overflow-wrap:anywhere] md:text-[clamp(36px,4.6vw,72px)]">Soft<br />tailoring</h2>
            <p className="mb-8 max-w-md text-[15px] leading-relaxed text-[#C9BFB2] md:text-[17px]">
              Unlined blazers, relaxed trousers and shirts cut to move. Pieces that work for the office on Friday and dinner on Saturday.
            </p>
            <Link to="/shop" className="btn self-start bg-cream text-ink hover:bg-brass">Shop the edit<Icon name="arrow" size={16} /></Link>
          </Reveal>
        </div>
      </section>

      {featured.length > 0 && (
        <section className="wrap pt-20 md:pt-28">
          <SectionHead title="Most wanted" to="/shop" link="Shop all" />
          <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-4 md:gap-x-5">
            {featured.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
          </div>
        </section>
      )}

      <PromoCard promo={promo} />

      <section className="wrap grid gap-3 pt-20 sm:grid-cols-3 md:gap-5 md:pt-28">
        {[
          ['truck', 'Delivery nationwide', 'Free on orders over ₦100,000, 2 to 4 working days.'],
          ['lock', 'Pay securely', 'Card, bank transfer and USSD through Paystack.'],
          ['refresh', 'Easy returns', 'Changed your mind? Return unworn pieces within 14 days.'],
        ].map(([icon, t, d], i) => (
          <Reveal key={t} delay={i * 90} className="flex gap-4 rounded-[24px] bg-cream p-6">
            <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-paper text-accent"><Icon name={icon} /></span>
            <div>
              <div className="font-medium">{t}</div>
              <p className="mt-1 text-sm leading-relaxed text-muted">{d}</p>
            </div>
          </Reveal>
        ))}
      </section>
    </>
  )
}
