import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon'

const DURATION = 6500 // how long each slide stays, in milliseconds

// Full-bleed homepage slideshow.
// Crossfading photos with a slow zoom, swipe on phones, arrows on laptops.
// It pauses while you hover, touch, or switch to another tab.
export default function HeroCarousel({ slides }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [cycle, setCycle] = useState(0) // restarts the timer after a manual change
  const touch = useRef(null)
  const count = slides.length
  const reduceMotion =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  const go = useCallback(
    (to) => {
      setIndex(((to % count) + count) % count)
      setCycle((c) => c + 1)
    },
    [count]
  )

  // Auto advance
  useEffect(() => {
    if (paused || reduceMotion || count < 2) return
    const t = setTimeout(() => go(index + 1), DURATION)
    return () => clearTimeout(t)
  }, [index, paused, reduceMotion, count, go, cycle])

  // Pause when the tab is hidden
  useEffect(() => {
    const onVis = () => setPaused(document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  // Keep index valid if the slide list changes (banners arrive from the database)
  useEffect(() => {
    if (index >= count) setIndex(0)
  }, [count, index])

  const onTouchStart = (e) => {
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
    setPaused(true)
  }
  const onTouchEnd = (e) => {
    const start = touch.current
    touch.current = null
    setPaused(false)
    if (!start) return
    const dx = e.changedTouches[0].clientX - start.x
    const dy = e.changedTouches[0].clientY - start.y
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(index + (dx < 0 ? 1 : -1))
  }

  const onKey = (e) => {
    if (e.key === 'ArrowRight') go(index + 1)
    if (e.key === 'ArrowLeft') go(index - 1)
  }

  const slide = slides[index] || slides[0]
  if (!slide) return null

  return (
    <section className="px-3 pt-1 md:px-6" aria-roledescription="carousel" aria-label="Featured collections">
      <div
        className="group/hero relative h-[72vh] min-h-[540px] overflow-hidden rounded-[28px] bg-[#2B2420] md:h-[calc(100vh-130px)] md:max-h-[880px] md:min-h-[620px] md:rounded-[36px]"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onKeyDown={onKey}
        tabIndex={0}
      >
        {/* Photos, stacked and crossfaded */}
        {slides.map((s, i) => {
          const active = i === index
          const near = active || i === (index + 1) % count || i === (index - 1 + count) % count
          return (
            <div
              key={s.id}
              className={`absolute inset-0 transition-opacity duration-[1100ms] ease-out ${active ? 'opacity-100' : 'opacity-0'}`}
              aria-hidden={!active}
            >
              {s.image && near ? (
                <img
                  src={s.image}
                  alt=""
                  loading={i === 0 ? 'eager' : 'lazy'}
                  fetchPriority={i === 0 ? 'high' : 'auto'}
                  className={`h-full w-full object-cover transition-transform duration-[8000ms] ease-out ${active && !reduceMotion ? 'scale-[1.07]' : 'scale-100'}`}
                />
              ) : (
                <div className="h-full w-full bg-[radial-gradient(120%_90%_at_75%_20%,#4A3D34_0%,#2B2420_55%,#1C1714_100%)]" />
              )}
            </div>
          )
        })}

        {/* Words */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent px-5 pb-8 pt-40 md:px-14 md:pb-14">
          <div key={slide.id} className="text-cream" aria-live="polite">
            <h1 className="display rise mb-4 max-w-4xl text-[56px] leading-[0.92] md:text-[clamp(88px,10vw,152px)]" style={{ animationDelay: '120ms' }}>
              {slide.headline}
            </h1>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <p className="rise max-w-sm text-[15px] leading-relaxed text-[#E9E1D4] md:text-[17px]" style={{ animationDelay: '240ms' }}>
                {slide.subtext}
              </p>
              <div className="rise flex flex-wrap items-center gap-2.5" style={{ animationDelay: '360ms' }}>
                <Link to={slide.link} className="btn bg-cream text-ink hover:bg-brass hover:text-ink">
                  {slide.button}
                  <Icon name="arrow" size={16} />
                </Link>
                {count > 1 && (
                  <div className="ml-1 hidden items-center gap-2 md:flex">
                    <button
                      type="button"
                      onClick={() => go(index - 1)}
                      aria-label="Previous slide"
                      className="grid h-12 w-12 place-items-center rounded-full border border-cream/50 text-cream transition-colors hover:bg-cream hover:text-ink"
                    >
                      <span className="rotate-180"><Icon name="arrow" size={16} /></span>
                    </button>
                    <button
                      type="button"
                      onClick={() => go(index + 1)}
                      aria-label="Next slide"
                      className="grid h-12 w-12 place-items-center rounded-full border border-cream/50 text-cream transition-colors hover:bg-cream hover:text-ink"
                    >
                      <Icon name="arrow" size={16} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
