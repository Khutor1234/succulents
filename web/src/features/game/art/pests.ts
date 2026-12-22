import type { PestId } from '../engine/types'
import { box, castShadow, type Ctx, fill, glow, INK, inside, line, oval, shade, tint } from './ink'
import { svg } from './itemKit'
import { PEST_SCENES } from './pestScenes'
import { TROUBLE_SCENES } from './pestTroubles'

/** Шкідники й негаразди зблизька, як у лупу: кругле віконце з листком, ґрунтом чи корінням */
export type PestArtId = PestId | 'rot' | 'stretch' | 'burn' | 'dry' | 'cold'

export interface PestScene {
  /** Колір тла */
  bg: string
  draw: (c: Ctx) => void
}
const SCENES: Record<PestArtId, PestScene> = { ...PEST_SCENES, ...TROUBLE_SCENES }

/** Малює в полі 100×100 від лівого верхнього кута; поза колом — прозоро */
export function paintPest(c: Ctx, id: PestArtId): void {
  const { bg, draw } = SCENES[id]
  const glass = oval(50, 49, 45)
  const all = box(0, 0, 100, 100)
  c.save()
  castShadow(c, 51, 94, 34, 5, 0.3)
  inside(c, glass, () => {
    fill(c, all, glow(c, 36, 28, 78, tint(bg, 0.6), bg, shade(bg, 0.4)))
    draw(c)
    fill(c, all, glow(c, 47, 45, 52, 'rgba(40,24,44,0)', 'rgba(40,24,44,0)', 'rgba(40,24,44,0)', 'rgba(40,24,44,.16)'))
    line(c, svg('M11,38 Q17,17 37,10'), 2.6, 'rgba(255,255,255,.6)')
  })
  // Тонка латунна оправа
  line(c, glass, 5.4, INK)
  line(c, glass, 2.9, '#ddb565')
  line(c, svg('M8,36 Q15,12 40,5.2'), 1.1, '#fff0c0')
  c.restore()
}
