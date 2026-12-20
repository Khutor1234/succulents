import { memo, useLayoutEffect, useRef, useState } from 'react'
import { PLANT_BOX, plantSprite } from './art/plant'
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
}

/** Рослина в горщику на сторінці; саму її малює art/plant.ts. Ширина — з className */
export const PlantArt = memo(function PlantArt({ look, condition, seed, pot, className, title }: PlantArtProps) {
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
})
