import { useEffect, useRef } from 'react'
import { paintPortrait } from './art/people'

/** Портрет у кружечку: героїня, крамар чи покупець */
export function Portrait({ who, size, className = '' }: { who: number | 'hero' | 'keeper'; size: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current?.getContext('2d')
    if (!c) return
    const k = Math.min(3, window.devicePixelRatio || 1)
    c.canvas.width = c.canvas.height = size * k
    c.scale(k, k)
    c.translate(size / 2, size / 2)
    paintPortrait(c, who, size / 2 - 1)
  }, [who, size])
  return <canvas ref={ref} aria-hidden className={`shrink-0 ${className}`} style={{ width: size, height: size }} />
}
