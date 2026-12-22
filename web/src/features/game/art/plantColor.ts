import { clamp, lerp, mix, rgb } from './ink'

/** Кольори рослин: живіші за дані з фото, з холодною тінню й теплим світлом */

function hsl(c: string): [number, number, number] {
  const [r, g, b] = rgb(c).map((v) => v / 255)
  const hi = Math.max(r, g, b)
  const lo = Math.min(r, g, b)
  const d = hi - lo
  const l = (hi + lo) / 2
  if (!d) return [0, 0, l]
  const h = hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, d / (1 - Math.abs(2 * l - 1)), l]
}
function fromHsl(h: number, s: number, l: number) {
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => {
    const k = (n + (((h % 360) + 360) % 360) / 30) % 12
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
      .toString(16)
      .padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`
}

/** Той самий колір, але живий: насиченіший; сизі рослини — морозно-блакитні, а не сірі */
export function liven(c: string, farina = 0) {
  let [h, s, l] = hsl(c)
  if (farina && h > 75 && h < 230) h = lerp(h, 198, [0, 0.04, 0.1, 0.2][farina] * clamp(1.25 - s * 2))
  if (s < 0.05 && farina) h = 215
  // Як на фото: лише трохи живіше за дані, без «мультяшної» насиченості
  s = clamp(s * 1.06 + 0.05 * Math.max(0, 1 - s / 0.45) * (farina > 1 ? 0.25 : 1), 0, 0.78)
  if (farina > 1) s *= 0.85
  if (l > 0.62) l -= (l - 0.62) * 0.42
  if (l < 0.34) {
    // Майже чорні — глибокі винні, а не бурі
    // Темні — шоколадно-винні, приглушені
    if (h < 40 || h > 300) h = lerp(h > 300 ? h - 360 : h, 4, 0.4)
    s = clamp(s * 0.72)
    l = lerp(l, 0.3, 0.12)
  }
  return fromHsl(h, s, l)
}
/** Ті самі кольори рахуються для кожного листка — пам'ятаємо */
function remember(f: (c: string, t: number) => string) {
  const seen = new Map<string, string>()
  return (c: string, t: number) => {
    const key = c + Math.round(t * 100)
    let v = seen.get(key)
    if (!v) {
      if (seen.size > 4000) seen.clear()
      seen.set(key, (v = f(c, t)))
    }
    return v
  }
}
/** Тінь: глибока, трохи холодніша */
export const deep = remember((c, t) => {
  const [h, s, l] = hsl(c)
  const cold = h > 60 && h < 250 ? lerp(h, 225, 0.16) : h >= 250 ? lerp(h, 262, 0.2) : h - 14
  return mix(c, fromHsl(cold, clamp(s * 1.12 + 0.06), l * 0.36), t)
})
/** Світло: тепле */
export const bright = remember((c, t) => {
  const [h, s, l] = hsl(c)
  return mix(c, fromHsl(h > 60 && h < 170 ? lerp(h, 62, 0.22) : h, clamp(s * 1.05), lerp(l, 0.96, 0.75)), t)
})
