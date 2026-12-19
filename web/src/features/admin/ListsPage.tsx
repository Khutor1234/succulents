import { useRemembered } from '../../app/remember'
import { Check, ChevronLeft, ChevronRight, ChevronsLeft, ListChecks, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { ProductRowsSkeleton } from '../../shared/Skeleton'
import type { Product } from '../../lib/types'
import { useAllProducts } from './api'
import { Row } from './ProductListPage'
import { useClearDone, useCreateList, useDeleteList, useRenameList, useReorderLists, useSellerLists, useToggleDone, useToggleInList, type SellerList } from './lists'

/**
 * «Товари → Списки» (?tab=lists): робочі списки продавця. Зверху — плашки зі списками (скільки ще не зроблено),
 * під ними — рослини вибраного списку: відмітити «зроблено», прибрати зі списку, відкрити рослину.
 * Рослини додають у список кнопкою на картці (у магазині, у списку товарів, на сторінці товару, у формі).
 */
const PICKED_KEY = 'succulents.pickedList'

export function ListsPage() {
  const { t } = useTranslation()
  const { data, isLoading } = useSellerLists()
  const lists = data ?? []
  // Назви списків з минулого разу — поки вантажаться, плашки вже на своїх місцях
  const names = useRemembered('listNames', data?.map((l) => l.name)) ?? []
  const create = useCreateList()
  // Вибраний список — в адресі (?list=…) і в пам'яті браузера: «Назад» чи перезавантаження лишають той самий список
  const [params, setParams] = useSearchParams()
  const picked = params.get('list') ?? localStorage.getItem(PICKED_KEY) ?? ''
  function setPicked(id: string) {
    localStorage.setItem(PICKED_KEY, id)
    setParams(
      (p) => {
        const next = new URLSearchParams(p)
        next.set('list', id)
        return next
      },
      { replace: true },
    )
  }
  const [newName, setNewName] = useState('')
  const current = lists.find((l) => l.id === picked) ?? lists[0]
  const reorder = useReorderLists()
  // Порядок списків — кнопками біля назви вибраного списку (перетягування на телефоні працювало ненадійно)
  function move(id: string, to: number) {
    const ids = lists.map((l) => l.id).filter((x) => x !== id)
    ids.splice(Math.max(0, Math.min(to, ids.length)), 0, id)
    reorder.mutate(ids)
  }

  async function createList() {
    const n = newName.trim()
    if (!n) return
    const list = await create.mutateAsync({ name: n })
    setNewName('')
    setPicked(list.id)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {isLoading &&
          names.map((n) => (
            <span key={n} className="inline-flex min-h-10 items-center rounded-full border-2 border-sand-200 bg-sand-50 py-1.5 pr-11 pl-4 text-sm font-bold text-sand-700">
              {n}
            </span>
          ))}
        {lists.map((l) => {
          const on = l.id === current?.id
          const left = l.items.filter((x) => !l.done.includes(x)).length
          return (
            <button
              key={l.id}
              type="button"
              onClick={() => setPicked(l.id)}
              aria-pressed={on}
              className={`inline-flex min-h-10 items-center gap-2 rounded-full border-2 py-1.5 pr-1.5 pl-4 text-sm font-bold transition-colors ${
                on ? 'border-lavender-700 bg-lavender-700 text-sand-50' : 'border-sand-200 bg-sand-50 text-ink hover:border-lavender-700'
              }`}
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
            className="w-52 min-w-0 rounded-full border-2 border-sand-200 bg-sand-50 min-h-10 px-4 py-1.5 text-base sm:text-sm focus:border-brand-500 focus:outline-none"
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

      {isLoading && names.length > 0 && <ProductRowsSkeleton count={4} />}
      {!isLoading && lists.length === 0 && (
        <p className="flex items-start gap-2 rounded-2xl border-2 border-dashed border-sand-300 p-4 text-sm text-sand-700">
          <ListChecks size={18} className="mt-0.5 shrink-0" aria-hidden />
          {t('admin.lists.emptyAll')}
        </p>
      )}
      {current && (
        <ListView
          key={current.id}
          list={current}
          index={lists.indexOf(current)}
          count={lists.length}
          onMove={(to) => move(current.id, to)}
        />
      )}
    </div>
  )
}

function ListView({ list, index, count, onMove }: { list: SellerList; index: number; count: number; onMove: (to: number) => void }) {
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
            <h2 className="min-w-0 flex-1 basis-full font-display text-xl font-extrabold break-words text-lavender-700 sm:basis-auto">{list.name}</h2>
            {/* Порядок списків: першим / на одне місце раніше / далі */}
            {count > 1 && (
              <>
                {(
                  [
                    [ChevronsLeft, 'moveFirst', 0],
                    [ChevronLeft, 'moveEarlier', index - 1],
                    [ChevronRight, 'moveLater', index + 1],
                  ] as const
                ).map(([Icon, key, to]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onMove(to)}
                    disabled={key === 'moveLater' ? index >= count - 1 : index === 0}
                    aria-label={t(`admin.lists.${key}`)}
                    title={t(`admin.lists.${key}`)}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-sand-300 text-sand-700 hover:border-lavender-700 disabled:opacity-35 disabled:hover:border-sand-300"
                  >
                    <Icon size={18} strokeWidth={2.25} aria-hidden />
                  </button>
                ))}
              </>
            )}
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
        <ul className="-mx-3 divide-y-2 divide-sand-200 sm:-mx-4">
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

/**
 * Рядок списку — такий самий, як у «Товари → Список» (фото, назва, ціна, кількість, усі кнопки),
 * плюс велика галочка «зроблено» на початку (зручно пальцем у теплиці) і «прибрати зі списку» в кінці.
 */
function Item({ product, done, onDone, onRemove }: { product?: Product; done: boolean; onDone: (done: boolean) => void; onRemove: () => void }) {
  const { t } = useTranslation()
  const check = (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={t('admin.lists.done')}
      onClick={() => onDone(!done)}
      className={`mr-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 transition-colors ${
        done ? 'border-brand-600 bg-brand-600 text-sand-50' : 'border-sand-300 text-transparent hover:border-brand-600'
      }`}
    >
      <Check size={18} strokeWidth={3} aria-hidden />
    </button>
  )
  const removeBtn = (
    <button
      type="button"
      onClick={onRemove}
      aria-label={t('admin.lists.remove')}
      title={t('admin.lists.remove')}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-sand-300 text-sand-700 hover:border-red-700 hover:text-red-700"
    >
      <X size={18} strokeWidth={2.25} aria-hidden />
    </button>
  )
  // Рослину видалили з магазину — лишається лише назва-нагадування й «прибрати»
  if (!product)
    return (
      <li className="flex items-center gap-3 px-2.5 py-2">
        {check}
        <span className="min-w-0 flex-1 text-sand-700 italic">{t('admin.lists.deleted')}</span>
        {removeBtn}
      </li>
    )
  return <Row product={product} lead={check} trail={removeBtn} done={done} />
}
