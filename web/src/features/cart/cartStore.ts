import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Localized } from '../../lib/types'

export interface CartItem {
  productId: string
  slug: string
  name: Localized
  /** Ціна лише для показу; сервер при оформленні бере ціну з бази. */
  price: number
  image?: string
  qty: number
  maxQty: number
  /** Живець (тег «cutting») — у кошику підказка, що це одна маленька рослинка без коріння. */
  cutting?: boolean
  /** Дітка (тег «baby») — так само підказка, що це одна маленька рослинка. */
  baby?: boolean
  /** У живця / дітки є своє фото (воно й показане) — тоді примітку «1 рослинка, 2–4 см» не показуємо */
  kindPhoto?: boolean
}

/** Теги-позначки позиції кошика — для «(живець)» / «(дітка)» до назви */
export const itemKinds = (item: Pick<CartItem, 'cutting' | 'baby'>) => [item.cutting && 'cutting', item.baby && 'baby'].filter((k): k is string => !!k)

interface CartState {
  items: CartItem[]
  add: (item: Omit<CartItem, 'qty'>, qty?: number) => void
  setQty: (productId: string, qty: number) => void
  remove: (productId: string) => void
  clear: () => void
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      add: (item, qty = 1) =>
        set((s) => {
          const existing = s.items.find((i) => i.productId === item.productId)
          if (existing) {
            return {
              items: s.items.map((i) =>
                i.productId === item.productId ? { ...i, ...item, qty: Math.min(i.qty + qty, item.maxQty) } : i,
              ),
            }
          }
          return { items: [...s.items, { ...item, qty: Math.min(qty, item.maxQty) }] }
        }),
      setQty: (productId, qty) =>
        set((s) => ({
          items: s.items.map((i) => (i.productId === productId ? { ...i, qty: Math.max(1, Math.min(qty, i.maxQty)) } : i)),
        })),
      remove: (productId) => set((s) => ({ items: s.items.filter((i) => i.productId !== productId) })),
      clear: () => set({ items: [] }),
    }),
    { name: 'cart' },
  ),
)

export const selectCount = (s: CartState) => s.items.reduce((sum, i) => sum + i.qty, 0)
export const selectTotal = (s: CartState) => s.items.reduce((sum, i) => sum + i.qty * i.price, 0)
