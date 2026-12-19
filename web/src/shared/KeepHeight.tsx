import { useEffect, useRef, type ReactNode } from 'react'

/** Розмітка залежить від ширини екрана, тож висоту пам'ятаємо окремо для кожної ширини */
const keyOf = (name: string) => `succulents.h.${name}.${window.innerWidth}`
const saved = (name: string) => {
  try {
    return Number(localStorage.getItem(keyOf(name))) || 0
  } catch {
    return 0
  }
}

/**
 * Місце під блок, що ще вантажиться: рівно стільки, скільки він займав минулого разу (уперше — `first` px),
 * щоб решта сторінки не стрибала, коли блок з'явиться.
 */
export function KeepHeight({ name, ready, first, children }: { name: string; ready: boolean; first: number; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = box.current
    if (!ready || !el) return
    const observer = new ResizeObserver(() => {
      try {
        localStorage.setItem(keyOf(name), String(el.offsetHeight))
      } catch {
        /* приватний режим */
      }
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [name, ready])
  return (
    <div ref={box} style={ready ? undefined : { minHeight: saved(name) || first }}>
      {children}
    </div>
  )
}
