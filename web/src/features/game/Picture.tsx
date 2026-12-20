import { useEffect, useRef } from 'react'
import type { Ctx } from './art/ink'
import { paintItem, type ItemId } from './art/items'
import { paintPest, type PestArtId } from './art/pests'
import type { BuyId, Fix } from './engine/advice'

/** Малюнок 100 × 100 одиниць потрібного розміру в пікселях */
function Picture({ paint, id, size, className = '' }: { paint: (c: Ctx) => void; id: string; size: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const draw = useRef(paint)
  useEffect(() => {
    draw.current = paint
  })
  useEffect(() => {
    const c = ref.current?.getContext('2d')
    if (!c) return
    const k = Math.min(3, window.devicePixelRatio || 1)
    c.canvas.width = c.canvas.height = Math.round(size * k)
    c.scale((size * k) / 100, (size * k) / 100)
    draw.current(c)
  }, [id, size])
  return <canvas ref={ref} aria-hidden className={`shrink-0 ${className}`} style={{ width: size, height: size }} />
}

export const ItemArt = ({ id, size = 64, className }: { id: ItemId; size?: number; className?: string }) => <Picture id={id} paint={(c) => paintItem(c, id)} size={size} className={className} />
export const PestArt = ({ id, size = 72, className }: { id: PestArtId; size?: number; className?: string }) => <Picture id={id} paint={(c) => paintPest(c, id)} size={size} className={className} />

export const artOf = (id: BuyId): ItemId => (id.startsWith('lamp:') ? 'lamp1' : id === 'grow' ? 'shelf' : (id as ItemId))
/** Чим робимо — малюнок для кнопки «що допоможе» */
export const fixArt = (f: Fix): ItemId | null => (f.cure ?? f.item ?? ({ repot: 'potTerracotta', inspect: 'loupe', lamp: 'lamp1' } as Partial<Record<Fix['do'], ItemId>>)[f.do]) ?? null
