import type { Rarity } from '../engine/rarity'
import { alpha, type Ctx, fill, glow, oval, random } from './ink'

/**
 * Аура рідкісності навколо рослини (прохання власниці 22.12.2026): що рідкісніша, то помітніше сяйво.
 * Звичайна — без нічого; незвичайна — ледь тепле світло; рідкісна — синє коло й кілька вогників;
 * дуже рідкісна — фіолетове сяйво з промінцями; легендарна — золоте, з променями й іскрами.
 * Координати — від дна горщика (0, 0), рослина — до y ≈ −100. time — секунди.
 */
export const AURA: Record<Rarity, { color: string; glow: number; motes: number; rays: number; stars: number } | null> = {
  common: null,
  uncommon: { color: '#6cc25a', glow: 0.3, motes: 1, rays: 0, stars: 0 },
  rare: { color: '#3d9bff', glow: 0.42, motes: 3, rays: 0, stars: 1 },
  epic: { color: '#a65cff', glow: 0.5, motes: 5, rays: 5, stars: 3 },
  legendary: { color: '#ffb300', glow: 0.6, motes: 8, rays: 8, stars: 6 },
}

/** Позаду рослини: світло на столі, ореол і промені */
export function auraBack(c: Ctx, r: Rarity, time: number, seed: number, size = 1) {
  const a = AURA[r]
  if (!a) return
  const breath = 0.82 + 0.18 * Math.sin(time * 1.6 + seed)
  c.save()
  // Звичайне накладання, а не 'lighter': на світлому піску світле сяйво інакше не видно
  // Світла пляма на столі
  fill(c, oval(0, -2, 46 * size, 9 * size), glow(c, 0, -2, 46 * size, alpha(a.color, a.glow * breath), alpha(a.color, a.glow * 0.4 * breath), alpha(a.color, 0)))
  // Ореол за рослиною
  const cy = -58 * size
  const R = 68 * size
  fill(c, oval(0, cy, R, R * 1.05), glow(c, 0, cy, R, alpha(a.color, a.glow * breath), alpha(a.color, a.glow * 0.85 * breath), alpha(a.color, a.glow * 0.45 * breath), alpha(a.color, 0)))
  // Промені, що повільно обертаються
  if (a.rays) {
    c.translate(0, cy)
    c.rotate(time * 0.25 + seed)
    for (let i = 0; i < a.rays; i++) {
      c.rotate((Math.PI * 2) / a.rays)
      const len = R * (1.05 + 0.12 * Math.sin(time * 2 + i * 1.7))
      const g = c.createLinearGradient(0, 0, 0, -len)
      g.addColorStop(0, alpha(a.color, 0))
      g.addColorStop(0.35, alpha(a.color, a.glow * 0.7 * breath))
      g.addColorStop(1, alpha(a.color, 0))
      c.fillStyle = g
      c.beginPath()
      c.moveTo(-4.5 * size, 0)
      c.lineTo(0, -len)
      c.lineTo(4.5 * size, 0)
      c.fill()
    }
  }
  c.restore()
}

/** Попереду рослини: вогники, що піднімаються, і іскри-зірочки */
export function auraFront(c: Ctx, r: Rarity, time: number, seed: number, size = 1) {
  const a = AURA[r]
  if (!a) return
  const rnd = random(seed)
  c.save()
  for (let i = 0; i < a.motes; i++) {
    const speed = 0.18 + rnd() * 0.14
    const t = (time * speed + rnd()) % 1
    const x = (rnd() * 2 - 1) * 40 * size + Math.sin(time * 1.3 + i * 2.1) * 5
    const y = (-8 - t * 112) * size
    const fade = Math.sin(t * Math.PI)
    const rr = (1.6 + rnd() * 1.6) * size
    fill(c, oval(x, y, rr * 3.2), glow(c, x, y, rr * 3.2, alpha(a.color, 0.75 * fade), alpha(a.color, 0)))
    fill(c, oval(x, y, rr * 0.7), alpha('#fffbe8', 0.9 * fade))
  }
  for (let i = 0; i < a.stars; i++) {
    const ang = rnd() * Math.PI * 2
    const dist = (30 + rnd() * 26) * size
    const x = Math.cos(ang) * dist
    const y = -58 * size + Math.sin(ang) * dist * 0.9
    const tw = Math.max(0, Math.sin(time * (1.4 + rnd()) + rnd() * 9))
    if (tw < 0.05) continue
    star(c, x, y, (3 + rnd() * 3) * size * tw, alpha('#fffbe8', tw), alpha(a.color, 0.6 * tw))
  }
  c.restore()
}

/** Чотирипроменева іскра */
function star(c: Ctx, x: number, y: number, r: number, core: string, halo: string) {
  fill(c, oval(x, y, r * 1.8), glow(c, x, y, r * 1.8, halo, 'rgba(0,0,0,0)'))
  c.fillStyle = core
  c.beginPath()
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4
    const d = i % 2 ? r * 0.22 : r
    c.lineTo(x + Math.cos(ang) * d, y + Math.sin(ang) * d)
  }
  c.fill()
}
