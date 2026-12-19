import { useState } from 'react'

/**
 * «Підстрибнути» лише коли значення справді змінилось, а не щоразу, як сторінка завантажилась (прохання власниці 20.12.2026).
 * Поява числа замість порожнього (дані довантажились) — теж без стрибка; fromEmpty — рахувати й її (сердечко «вподобано»).
 */
export function usePop(value: unknown, fromEmpty = false): string {
  const [last, setLast] = useState(value)
  const [pop, setPop] = useState(false)
  if (value !== last) {
    setLast(value)
    setPop(fromEmpty || !!last)
  }
  return pop ? 'animate-pop' : ''
}
