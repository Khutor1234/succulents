import { COLOR_IDS, PLANT_COLORS, type PlantColor, type PlantTraits } from '../../../lib/plantTraits'
import type { PlantLook } from '../look'

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const cache = new Map<string, PlantColor>()

/** Найближчий колір зі спільного списку (той самий, що й у колекціях) — щоб назвати його словом */
export function colourOf(hex: string): PlantColor {
  const known = cache.get(hex)
  if (known) return known
  const a = rgb(hex)
  let best: PlantColor = 'green'
  let min = Infinity
  for (const id of COLOR_IDS) {
    const b = rgb(PLANT_COLORS[id])
    // Відтінок важливіший за яскравість: темна й світла зелень — однаково зелена
    const d = a.map((n, i) => n - b[i])
    const light = (d[0] + d[1] + d[2]) / 3
    const dist = d.reduce((sum, n) => sum + (n - light) ** 2, 0) * 2 + light ** 2
    if (dist < min) [min, best] = [dist, id]
  }
  cache.set(hex, best)
  return best
}

/** Вигляд у грі → спільні ознаки (lib/plantTraits.ts), напр. щоб показати рослину з гри в колекції */
export function toTraits(l: PlantLook): PlantTraits {
  const forms: NonNullable<PlantTraits['forms']> = []
  if (l.variegation !== 'none') forms.push('variegata')
  if (l.crest) forms.push('cristata')
  if (l.monstrose) forms.push('monstrose')
  return {
    leaf: l.ruffle >= 2 ? 'wavy' : l.leaf,
    colors: [...new Set([colourOf(l.color), ...(l.variegation !== 'none' ? [colourOf(l.variegationColor)] : [])])],
    ...(l.edgeWidth > 0 && { edge: colourOf(l.edge) }),
    surface: l.bumps ? 'bumpy' : l.fuzz ? 'fuzzy' : l.farina >= 2 ? 'powdery' : 'smooth',
    growth: l.growth,
    ...(forms.length > 0 && { forms }),
  }
}
