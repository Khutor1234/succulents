import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { Product } from '../../lib/types'
import { ICON } from '../../shared/icon'
import { ProductCard } from './ProductCard'

const GAP = 20 // gap-5
const EVERY = 2500 // мс між кроками
const SLIDE = 800 // мс самого руху
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2) // м'який старт і зупинка

/**
 * Один ряд карток, що гортається (прохання власниці 16.12.2026 — «Нові надходження» на головній):
 * на телефоні — пальцем (видно край наступної картки), на комп'ютері — стрілками біля заголовка.
 * Картки такої самої ширини, як у сітці: 1 / 2 / 3 у ряд.
 * Сам їде по колу без кінця: кожні 2,5 с плавно на одну картку. Ряд намальовано двічі поспіль — коли перша копія
 * проїхала, непомітно перескакуємо на той самий вигляд на початку. Поки на ньому курсор чи палець — стоїть.
 */
export function ProductCarousel({ products, asBuyer = false, title }: { products: Product[]; asBuyer?: boolean; title: ReactNode }) {
  const { t } = useTranslation()
  const track = useRef<HTMLDivElement>(null)
  const moving = useRef(false)
  const [loop, setLoop] = useState(false) // карток більше, ніж уміщається
  const [paused, setPaused] = useState(false)

  const step = () => ((track.current?.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0) + GAP
  const setWidth = () => products.length * step()

  // Чи є що гортати
  useEffect(() => {
    const el = track.current
    if (!el) return
    const update = () => setLoop(products.length * step() - GAP > el.clientWidth + 4)
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products.length])

  // Пальцем прогорнули за першу копію — непомітно назад на той самий вигляд
  useEffect(() => {
    const el = track.current
    if (!el || !loop) return
    const wrap = () => {
      if (moving.current) return
      const w = setWidth()
      if (el.scrollLeft >= w) el.scrollLeft -= w
    }
    el.addEventListener('scroll', wrap, { passive: true })
    return () => el.removeEventListener('scroll', wrap)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loop, products.length])

  // Плавний рух на одну картку (свій, бо вбудований «smooth» різкий і з прилипанням смикається)
  const go = (dir: 1 | -1) => {
    const el = track.current
    if (!el || moving.current) return
    const w = setWidth()
    if (loop && dir === -1 && el.scrollLeft < step() / 2) el.scrollLeft += w
    const from = el.scrollLeft
    const to = from + dir * step()
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.scrollLeft = to
      return
    }
    moving.current = true
    el.style.scrollSnapType = 'none'
    const start = performance.now()
    const frame = (now: number) => {
      const p = Math.min(1, (now - start) / SLIDE)
      el.scrollLeft = from + (to - from) * ease(p)
      if (p < 1) return requestAnimationFrame(frame)
      if (loop && el.scrollLeft >= w) el.scrollLeft -= w
      el.style.scrollSnapType = ''
      moving.current = false
    }
    requestAnimationFrame(frame)
  }

  // Сам їде по колу; людям, що вимкнули рух у системі, — ні
  useEffect(() => {
    if (paused || !loop) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = window.setInterval(() => go(1), EVERY)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, loop])

  const arrow = 'hidden h-11 w-11 items-center justify-center rounded-xl border-2 border-sand-300 text-brand-600 transition-colors hover:border-brand-600 md:flex'
  const items = loop ? [...products, ...products] : products

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-4">
        {title}
        {loop && (
          <div className="flex gap-2">
            <button type="button" onClick={() => go(-1)} aria-label={t('home.carouselPrev')} className={arrow}>
              <ChevronLeft {...ICON} />
            </button>
            <button type="button" onClick={() => go(1)} aria-label={t('home.carouselNext')} className={arrow}>
              <ChevronRight {...ICON} />
            </button>
          </div>
        )}
      </div>
      <div
        ref={track}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => window.setTimeout(() => setPaused(false), 3000)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-5 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((p, i) => (
          <div
            key={`${p.id}-${i < products.length ? 0 : 1}`}
            className="flex w-[85%] shrink-0 snap-start flex-col min-[480px]:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)] [&>article]:flex-1"
          >
            <ProductCard product={p} index={i % products.length} asBuyer={asBuyer} />
          </div>
        ))}
      </div>
    </>
  )
}
