import { Check, ListChecks, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useMarkName } from '../../shared/kinds'
import type { Product } from '../../lib/types'
import { SmallImage, SucculentIcon } from '../../shared/ui'
import { useAllProducts } from './api'
import { useClearDone, useCreateList, useDeleteList, useRenameList, useReorderLists, useSellerLists, useToggleDone, useToggleInList, type SellerList } from './lists'

/**
 * «Товари → Списки» (?tab=lists): робочі списки продавця. Зверху — плашки зі списками (скільки ще не зроблено),
 * під ними — рослини вибраного списку: відмітити «зроблено», прибрати зі списку, відкрити рослину.
 * Рослини додають у список кнопкою на картці (у магазині, у списку товарів, на сторінці товару, у формі).
 */
export function ListsPage() {
  const { t } = useTranslation()
  const { data: lists = [], isLoading } = useSellerLists()
  const create = useCreateList()
  const [picked, setPicked] = useState('')
  const [newName, setNewName] = useState('')
  const current = lists.find((l) => l.id === picked) ?? lists[0]
  const drag = useDragOrder(lists.map((l) => l.id))
  const shown = drag.order ? drag.order.map((id) => lists.find((l) => l.id === id)).filter((l): l is SellerList => !!l) : lists

  async function createList() {
    const n = newName.trim()
    if (!n) return
    const list = await create.mutateAsync({ name: n })
    setNewName('')
    setPicked(list.id)
  }

  return (
    <div className="space-y-4">
      <div ref={drag.wrap} className="flex flex-wrap items-center gap-2">
        {shown.map((l) => {
          const on = l.id === current?.id
          const left = l.items.filter((x) => !l.done.includes(x)).length
          return (
            <button
              key={l.id}
              type="button"
              data-list-id={l.id}
              {...drag.handlers(l.id)}
              onClick={() => !drag.justDropped() && setPicked(l.id)}
              aria-pressed={on}
              className={`inline-flex min-h-10 items-center gap-2 rounded-full border-2 py-1.5 pr-1.5 pl-4 text-sm font-bold transition-[colors,transform,box-shadow] select-none [-webkit-touch-callout:none] ${
                on ? 'border-lavender-700 bg-lavender-700 text-sand-50' : 'border-sand-200 bg-sand-50 text-ink hover:border-lavender-700'
              } ${drag.dragging === l.id ? 'relative z-10 scale-110 cursor-grabbing shadow-[0_10px_24px_-8px_rgba(43,33,24,0.45)]' : ''}`}
            >
              {l.name}
              <span
                className={`inline-flex h-6 min-w-7 items-center justify-center rounded-full px-1.5 text-[11px] tabular-nums ${on ? 'bg-sand-50/25' : 'bg-sand-200 text-sand-700'}`}
              >
                {left}
              </span>
            </button>
          )
        })}
        {/* Новий список */}
        <form
          className="flex items-center gap-1.5"
          onSubmit={(e) => {
            e.preventDefault()
            createList()
          }}
        >
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={t('admin.lists.newPlaceholder')}
            aria-label={t('admin.lists.new')}
            className="w-52 min-w-0 rounded-full border-2 border-sand-200 bg-sand-50 px-4 py-1.5 text-sm focus:border-brand-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!newName.trim() || create.isPending}
            aria-label={t('admin.lists.create')}
            title={t('admin.lists.create')}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sand-50 hover:bg-brand-700 disabled:opacity-40"
          >
            <Plus size={18} strokeWidth={2.5} aria-hidden />
          </button>
        </form>
      </div>

      {lists.length > 1 && <p className="-mt-2 text-xs text-sand-700">{t('admin.lists.dragHint')}</p>}
      {isLoading && <p className="text-sand-700">{t('loading')}</p>}
      {!isLoading && lists.length === 0 && (
        <p className="flex items-start gap-2 rounded-2xl border-2 border-dashed border-sand-300 p-4 text-sm text-sand-700">
          <ListChecks size={18} className="mt-0.5 shrink-0" aria-hidden />
          {t('admin.lists.emptyAll')}
        </p>
      )}
      {current && <ListView key={current.id} list={current} />}
    </div>
  )
}

/**
 * Перетягування плашок списків: довге натискання (пальцем чи мишкою) — плашка «піднімається» й їде за пальцем,
 * сусідні розсуваються; відпустили — новий порядок зберігається. Звичайне натискання — як раніше, вибір списку.
 * Рушили пальцем до того, як плашка піднялась, — це прокрутка сторінки, перетягування не починається.
 */
function useDragOrder(ids: string[]) {
  const reorder = useReorderLists()
  const [dragging, setDragging] = useState<string | null>(null)
  const [order, setOrder] = useState<string[] | null>(null)
  const press = useRef<{ x: number; y: number; timer: ReturnType<typeof setTimeout> } | null>(null)
  const dropped = useRef(0)
  const wrap = useRef<HTMLDivElement>(null)
  const active = useRef(false)

  // Поки плашку тягнуть — сторінка під пальцем не прокручується
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const stop = (e: TouchEvent) => active.current && e.preventDefault()
    el.addEventListener('touchmove', stop, { passive: false })
    return () => el.removeEventListener('touchmove', stop)
  }, [])

  const cancelPress = () => {
    if (press.current) clearTimeout(press.current.timer)
    press.current = null
  }
  const finish = () => {
    cancelPress()
    if (active.current && order && order.join() !== ids.join()) reorder.mutate(order)
    if (active.current) dropped.current = Date.now()
    active.current = false
    setDragging(null)
    setOrder(null)
  }

  return {
    wrap,
    dragging,
    order,
    // Відпустили після перетягування — цей «клік» не вибирає список
    justDropped: () => Date.now() - dropped.current < 400,
    handlers: (id: string) => ({
      onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
        if (e.button !== 0) return
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
          // Буває, що вказівник уже не активний — тоді й без захоплення працює
        }
        cancelPress()
        press.current = {
          x: e.clientX,
          y: e.clientY,
          timer: setTimeout(() => {
            active.current = true
            setDragging(id)
            setOrder(ids)
            navigator.vibrate?.(25)
          }, 400),
        }
      },
      onPointerMove: (e: PointerEvent<HTMLButtonElement>) => {
        if (!active.current) {
          // Рушили, поки плашка ще не піднялась, — це не перетягування
          if (press.current && Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) > 8) cancelPress()
          return
        }
        const over = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-list-id]')?.dataset.listId
        if (!over || over === id) return
        setOrder((cur) => {
          if (!cur) return cur
          const next = cur.filter((x) => x !== id)
          next.splice(cur.indexOf(over), 0, id)
          return next
        })
      },
      onPointerUp: finish,
      onPointerCancel: finish,
      // Довге натискання на телефоні — без меню «копіювати / виділити»
      onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
    }),
  }
}

function ListView({ list }: { list: SellerList }) {
  const { t } = useTranslation()
  const { data: products } = useAllProducts(true)
  const toggleDone = useToggleDone()
  const toggleIn = useToggleInList()
  const clearDone = useClearDone()
  const rename = useRenameList()
  const remove = useDeleteList()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(list.name)
  const byId = new Map((products ?? []).map((p) => [p.id, p]))
  // Спершу те, що ще треба зробити (у порядку додавання), зроблене — внизу
  const items = list.items.filter((x) => !byId.get(x)?.disabled)
  const ids = [...items.filter((x) => !list.done.includes(x)), ...items.filter((x) => list.done.includes(x))]

  return (
    <section className="rounded-3xl border-2 border-sand-200 bg-sand-50 p-3 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {editing ? (
          <form
            className="flex min-w-0 flex-1 gap-1.5"
            onSubmit={(e) => {
              e.preventDefault()
              if (name.trim()) rename.mutate({ listId: list.id, name })
              setEditing(false)
            }}
          >
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-label={t('admin.lists.rename')}
              className="min-w-0 flex-1 rounded-xl border-2 border-brand-500 bg-sand-50 px-3 py-1.5 font-display text-lg font-extrabold focus:outline-none"
            />
            <button type="submit" aria-label={t('admin.save')} className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-sand-50">
              <Check size={18} strokeWidth={2.5} aria-hidden />
            </button>
          </form>
        ) : (
          <>
            <h2 className="min-w-0 flex-1 font-display text-xl font-extrabold break-words text-lavender-700">{list.name}</h2>
            <button
              type="button"
              onClick={() => setEditing(true)}
              aria-label={t('admin.lists.rename')}
              title={t('admin.lists.rename')}
              className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-sand-300 text-sand-700 hover:border-brand-600"
            >
              <Pencil size={16} strokeWidth={2.25} aria-hidden />
            </button>
          </>
        )}
        {list.done.length > 0 && (
          <button
            type="button"
            onClick={() => clearDone.mutate(list)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border-2 border-sand-300 px-3 text-sm font-bold text-sand-700 hover:border-brand-600"
          >
            <Check size={16} strokeWidth={2.5} aria-hidden />
            {t('admin.lists.clearDone', { count: list.done.length })}
          </button>
        )}
        <button
          type="button"
          onClick={() => window.confirm(t('admin.lists.deleteConfirm', { name: list.name })) && remove.mutate(list.id)}
          aria-label={t('admin.lists.delete')}
          title={t('admin.lists.delete')}
          className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-red-700 text-red-700 hover:bg-red-700 hover:text-sand-50"
        >
          <Trash2 size={16} strokeWidth={2.25} aria-hidden />
        </button>
      </div>

      {ids.length === 0 ? (
        <p className="text-sm text-sand-700">{t('admin.lists.emptyList')}</p>
      ) : (
        <ul className="divide-y-2 divide-sand-200">
          {ids.map((id) => (
            <Item
              key={id}
              product={byId.get(id)}
              done={list.done.includes(id)}
              onDone={(done) => toggleDone.mutate({ listId: list.id, productId: id, done })}
              onRemove={() => toggleIn.mutate({ listId: list.id, productId: id, on: false })}
            />
          ))}
        </ul>
      )}
    </section>
  )
}

/** Рядок списку: велика галочка «зроблено» (зручно пальцем у теплиці), фото, назва, скільки на складі, прибрати. */
function Item({ product, done, onDone, onRemove }: { product?: Product; done: boolean; onDone: (done: boolean) => void; onRemove: () => void }) {
  const { t } = useTranslation()
  const markName = useMarkName()
  const name = product ? markName(product.name.uk, product.tags) : t('admin.lists.deleted')
  return (
    <li className={`flex items-center gap-3 py-2 ${done ? 'opacity-55' : ''}`}>
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={t('admin.lists.done')}
        onClick={() => onDone(!done)}
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 transition-colors ${
          done ? 'border-brand-600 bg-brand-600 text-sand-50' : 'border-sand-300 text-transparent hover:border-brand-600'
        }`}
      >
        <Check size={18} strokeWidth={3} aria-hidden />
      </button>
      {product?.images[0] ? (
        <SmallImage src={product.images[0]} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
      ) : (
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-sand-200 text-brand-600">
          <SucculentIcon className="w-6" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        {product ? (
          <Link to={`/product/${product.slug}`} className={`block font-bold break-words hover:text-brand-600 ${done ? 'line-through' : ''}`}>
            {name}
          </Link>
        ) : (
          <span className="block text-sand-700 italic">{name}</span>
        )}
        {product && <span className="text-xs text-sand-700">{t('admin.lists.stock', { count: product.stock })}</span>}
      </div>
      <button
        type="button"
        onClick={onRemove}
        aria-label={t('admin.lists.remove')}
        title={t('admin.lists.remove')}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sand-700 hover:bg-sand-200"
      >
        <X size={18} strokeWidth={2.25} aria-hidden />
      </button>
    </li>
  )
}
