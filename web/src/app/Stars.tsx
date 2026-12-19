/** Розкидані зірки: [ліворуч %, зверху %, розмір px]. Сталі, щоб небо було однакове на кожній сторінці й після перезавантаження */
const STARS = Array.from({ length: 46 }, (_, i) => {
  // «Золотий» крок розкладає точки рівномірно, але не рядами
  const x = (i * 61.803 + 7) % 100
  const y = (i * 38.197 + (i % 5) * 4.1 + 3) % 100
  return [x, y, [2, 3, 2, 2, 4, 2, 3][i % 7]] as const
})

/**
 * Зоряне небо на тлі всіх сторінок — лише в темній темі, як зорі на головній (прохання власниці 20.12.2026).
 * Лежить позаду всього (-z-10; межа — `isolate` у Layout, інакше зорі сховалися б за тлом сторінки), тож картки й блоки його закривають; стоїть на місці, коли сторінку гортають.
 */
export function Stars() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 hidden overflow-hidden dark:block" aria-hidden data-stars>
      {STARS.map(([x, y, size], i) => (
        <span
          key={i}
          className={`absolute rounded-full bg-ink ${i % 3 ? 'opacity-45' : 'animate-twinkle'}`}
          style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, animationDelay: `${i * -0.7}s`, animationDuration: `${3 + (i % 4)}s` }}
        />
      ))}
    </div>
  )
}
