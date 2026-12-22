import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { auraBack, auraFront, AURA } from './art/aura'
import { PLANT_BOX, plantSprite } from './art/plant'
import type { Rarity } from './engine/rarity'
import type { PlantLook } from './look'
import type { PlantCondition, PotKind } from './plantArtTypes'

export type { PlantCondition, PlantPest, PotKind } from './plantArtTypes'

export interface PlantArtProps {
  look: PlantLook
  condition?: Partial<PlantCondition>
  /** Стале число — щоб однакові рослини трохи різнились */
  seed?: number
  pot?: PotKind
  className?: string
  title?: string
  /** Аура рідкісності навколо рослини */
  rarity?: Rarity
}

/** Рослина в горщику на сторінці; саму її малює art/plant.ts. Ширина — з className */
export const PlantArt = memo(function PlantArt(props: PlantArtProps) {
  const { rarity, condition, className, ...rest } = props
  if (!rarity || !AURA[rarity] || condition?.dead) return <PlantCanvas {...props} />
  return (
    <span className={'relative isolate block ' + (className ?? '')} style={{ aspectRatio: `${PLANT_BOX.w} / ${PLANT_BOX.h}` }}>
      <Aura rarity={rarity} seed={rest.seed ?? 1} part="back" />
      {/* Сама рослина — на всю ширину обгортки */}
      <PlantCanvas {...rest} condition={condition} className="relative z-10 block w-full" />
      <Aura rarity={rarity} seed={rest.seed ?? 1} part="front" />
    </span>
  )
})

function PlantCanvas({ look, condition, seed, pot, className, title }: PlantArtProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [width, setWidth] = useState(0)

  useLayoutEffect(() => {
    const el = ref.current!
    // Крок 8 точок — щоб при зміні розміру вікна не перемальовувати щоразу
    const measure = () => setWidth(Math.ceil(el.clientWidth / 8) * 8)
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  useLayoutEffect(() => {
    if (!width) return
    const el = ref.current!
    const sprite = plantSprite(look, { condition, seed, pot }, width)
    el.width = sprite.width
    el.height = sprite.height
    el.getContext('2d')!.drawImage(sprite, 0, 0)
  }, [look, condition, seed, pot, width])

  return (
    <canvas
      ref={ref}
      width={PLANT_BOX.w}
      height={PLANT_BOX.h}
      className={className}
      style={{ aspectRatio: `${PLANT_BOX.w} / ${PLANT_BOX.h}`, objectFit: 'contain' }}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      title={title}
    />
  )
}

/** Скільки місця довкола рослини для сяйва, частка ширини */
const PAD = 0.3

/** Сяйво живе, лише поки його видно; хто просив менше руху — нерухоме */
function Aura({ rarity, seed, part }: { rarity: Rarity; seed: number; part: 'back' | 'front' }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = ref.current!
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame = 0
    let shown = false
    const draw = (now: number) => {
      const w = Math.round(el.clientWidth * devicePixelRatio)
      const h = Math.round(el.clientHeight * devicePixelRatio)
      if (!w || !h) return
      if (el.width !== w || el.height !== h) Object.assign(el, { width: w, height: h })
      const c = el.getContext('2d')!
      c.setTransform(1, 0, 0, 1, 0, 0)
      c.clearRect(0, 0, w, h)
      // Рослина займає середину: ширина без полів — PLANT_BOX.w; дно горщика — як у теплиці
      const u = w / (PLANT_BOX.w * (1 + PAD * 2))
      c.setTransform(u, 0, 0, u, (PLANT_BOX.w * PAD + PLANT_BOX.w / 2) * u, (PLANT_BOX.w * PAD + 133.75) * u)
      c.scale(1.25, 1.25)
      const t = still ? 0 : now / 1000
      if (part === 'back') auraBack(c, rarity, t, Math.abs(seed))
      else auraFront(c, rarity, t, Math.abs(seed))
      if (shown && !still) frame = requestAnimationFrame(draw)
    }
    const watch = new IntersectionObserver(([e]) => {
      shown = e.isIntersecting
      cancelAnimationFrame(frame)
      if (shown) frame = requestAnimationFrame(draw)
    })
    watch.observe(el)
    return () => {
      watch.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [rarity, seed, part])
  return (
    <canvas
      ref={ref}
      aria-hidden
      className={'pointer-events-none absolute ' + (part === 'back' ? 'z-0' : 'z-20')}
      style={{ left: `-${PAD * 100}%`, top: `-${PAD * 100 * (PLANT_BOX.w / PLANT_BOX.h)}%`, width: `${100 + PAD * 200}%`, height: `calc(100% + ${PAD * 200 * (PLANT_BOX.w / PLANT_BOX.h)}%)` }}
    />
  )
}
