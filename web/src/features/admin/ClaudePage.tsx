import { useMutation, useQueryClient } from '@tanstack/react-query'
import { arrayUnion, doc, serverTimestamp, writeBatch } from 'firebase/firestore'
import { ArrowRight, Check, ClipboardCopy, ClipboardPaste, EyeOff, ExternalLink, Pencil, RotateCcw, Search, Sprout } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { FormSkeleton } from '../../shared/Skeleton'
import { db } from '../../firebase/config'
import { nameKey } from '../../lib/plantName'
import { PLANT_CATEGORY } from '../../lib/plants'
import { normalize } from '../../lib/search'
import type { Product } from '../../lib/types'
import { useHere } from '../../shared/navigation'
import { Button, Select, SmallImage } from '../../shared/ui'
import { useSaveOriginChecks, useSetFixDismissal, type SavedCheck } from './api'
import {
  CHANGE_FIELDS,
  checkTask,
  CREATED,
  draftOf,
  lineageText,
  mergeAnswers,
  newPlantsTask,
  newProduct,
  parseAnswer,
  useClaudePlan,
  type Change,
  type ClaudePlan,
  type NewPlant,
  type NewPlantDraft,
  type PlantChanges,
} from './claudeTask'
import { useTab } from './TabBar'

const NO_PRODUCTS: Product[] = []
const NO_PLAN: ClaudePlan = { plants: [], created: [], related: [], checked: new Set() }
const VIEWS = ['copy', 'answer'] as const
const FIELD = 'w-full rounded-xl border-2 border-sand-200 bg-sand-50 px-3.5 py-2.5 focus:border-brand-500 focus:outline-none'

/**
 * «Завдання Claude» — перша вкладка «Інструментів», два кроки:
 * «Скопіювати» — що зробити й з якими рослинами (або нові рослини з фото) → текст для чату;
 * «Відповідь» (?view=answer) — вставити таблицю Claude → «Було → Стане» і нові рослини; записується лише вибране.
 */
export function ClaudePage() {
  const { t } = useTranslation()
  const [view, setView] = useTab(VIEWS, 'view')
  const { products, answers, plan, count } = useClaudePlan()
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2" role="tablist" aria-label={t('admin.fixes.tabs.claude')}>
        {VIEWS.map((id, i) => {
          const on = view === id
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setView(id)}
              className={`flex min-h-14 items-center gap-2.5 rounded-2xl border-2 px-3 py-2 text-left leading-tight font-bold transition-colors sm:px-4 ${
                on ? 'border-brand-600 bg-brand-100/60 text-ink' : 'border-sand-200 bg-sand-50 text-sand-700 hover:border-brand-500/40'
              }`}
            >
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm ${on ? 'bg-brand-600 text-sand-50' : 'bg-sand-200 text-sand-800'}`}>
                {i + 1}
              </span>
              <span className="min-w-0">{t(`admin.claude.views.${id}`)}</span>
              {id === 'answer' && !!count && <span className="ml-auto rounded-full bg-sunset-600 px-2 py-0.5 text-sm text-sand-50 tabular-nums">{count}</span>}
            </button>
          )
        })}
      </div>
      {view === 'copy' ? (
        // Поки рослини вантажаться — та сама сторінка з порожнім списком, а не інші обриси
        <CopyStep products={products ?? NO_PRODUCTS} plan={plan ?? NO_PLAN} onNext={() => setView('answer')} />
      ) : !products || !answers || !plan ? (
        <FormSkeleton sections={1} />
      ) : (
        <AnswerStep products={products} answers={answers} plan={plan} />
      )}
    </div>
  )
}

/* ---------- 1. Скопіювати завдання ---------- */

const PRESETS = ['origin', 'names', 'descriptions', 'all'] as const
const UNCHECKED = '__unchecked'
const OTHER = '__other'

function CopyStep({ products, plan, onNext }: { products: Product[]; plan: ClaudePlan; onNext: () => void }) {
  const { t } = useTranslation()
  const [mode, setMode] = useState<'check' | 'new'>('check')
  const [tasks, setTasks] = useState({ check: t('admin.claude.presets.origin.text'), new: t('admin.claude.newTask') })
  const task = tasks[mode]
  const [group, setGroup] = useState('')
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [status, setStatus] = useState<'copied' | 'failed' | null>(null)
  // Будь-яка зміна — і скопійоване вже не те, що на екрані: знову кнопка «Скопіювати»
  const change = (fn: () => void) => {
    setStatus(null)
    fn()
  }
  const setTask = (text: string) => change(() => setTasks((s) => ({ ...s, [mode]: text })))

  const available = useMemo(() => products.filter((p) => !p.disabled).sort((a, b) => a.name.uk.localeCompare(b.name.uk)), [products])
  const plants = useMemo(() => available.filter((p) => p.category === PLANT_CATEGORY), [available])
  const genera = useMemo(() => {
    const n = new Map<string, number>()
    for (const p of plants) if (p.genus) n.set(p.genus, (n.get(p.genus) ?? 0) + 1)
    return [...n].sort(([a], [b]) => a.localeCompare(b))
  }, [plants])
  const unchecked = plants.filter((p) => !plan.checked.has(p.id))
  const others = available.filter((p) => p.category !== PLANT_CATEGORY)

  const inGroup = group === '' ? plants : group === UNCHECKED ? unchecked : group === OTHER ? others : plants.filter((p) => p.genus === group)
  const words = normalize(query).split(/\s+/).filter(Boolean)
  const shown = inGroup.filter((p) => {
    const text = normalize([p.name.uk, ...(p.aliases ?? [])].join(' '))
    return words.every((w) => text.includes(w))
  })
  // Нічого не позначено — копіюємо все, що показано
  const chosen = picked.size ? available.filter((p) => picked.has(p.id)) : shown
  const allShown = shown.length > 0 && shown.every((p) => picked.has(p.id))
  const pick = (ids: string[], on: boolean) =>
    change(() =>
      setPicked((s) => {
        const next = new Set(s)
        ids.forEach((id) => (on ? next.add(id) : next.delete(id)))
        return next
      }),
    )

  async function copy() {
    try {
      await navigator.clipboard.writeText(mode === 'check' ? checkTask(task, chosen, plan) : newPlantsTask(task, products))
      setStatus('copied')
    } catch {
      setStatus('failed')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex w-fit max-w-full rounded-xl bg-sand-200 p-1">
        {(['check', 'new'] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => change(() => setMode(m))}
            className={`min-h-10 rounded-lg px-3 text-sm font-bold transition-colors sm:px-4 ${mode === m ? 'bg-sand-50 text-ink shadow-sm' : 'text-sand-700 hover:text-ink'}`}
          >
            {t(`admin.claude.modes.${m}`)}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        <label className="block">
          <span className="mb-1.5 block font-bold">{t('admin.claude.task')}</span>
          <textarea rows={3} value={task} onChange={(e) => setTask(e.target.value)} className={FIELD} />
        </label>
        {mode === 'check' && (
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((id) => {
              const text = t(`admin.claude.presets.${id}.text`)
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={task === text}
                  onClick={() => setTask(text)}
                  className={`min-h-9 rounded-full px-3.5 text-sm font-bold transition-colors ${task === text ? 'bg-brand-600 text-sand-50' : 'bg-sand-200 text-sand-800 hover:bg-sand-300'}`}
                >
                  {t(`admin.claude.presets.${id}.label`)}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {mode === 'check' && (
        <div className="space-y-2">
          <p className="font-bold">{t('admin.claude.which')}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <Select value={group} onChange={(e) => change(() => setGroup(e.target.value))} aria-label={t('admin.claude.which')}>
              <option value="">{t('admin.claude.groups.all', { count: plants.length })}</option>
              {unchecked.length > 0 && <option value={UNCHECKED}>{t('admin.claude.groups.unchecked', { count: unchecked.length })}</option>}
              {genera.map(([g, n]) => (
                <option key={g} value={g}>{`${g} (${n})`}</option>
              ))}
              {others.length > 0 && <option value={OTHER}>{t('admin.claude.groups.other', { count: others.length })}</option>}
            </Select>
            <label className="relative block">
              <Search size={18} strokeWidth={2.25} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sand-700" aria-hidden />
              <input
                type="search"
                value={query}
                onChange={(e) => change(() => setQuery(e.target.value))}
                placeholder={t('admin.claude.find')}
                aria-label={t('admin.claude.find')}
                className={`${FIELD} pl-10`}
              />
            </label>
          </div>
          <div className="overflow-hidden rounded-2xl border-2 border-sand-200 bg-sand-50">
            <div className="flex min-h-11 items-center gap-3 border-b-2 border-sand-200 px-3 text-sm font-bold">
              <label className="flex min-h-11 cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={allShown}
                  disabled={!shown.length}
                  onChange={() => pick(shown.map((p) => p.id), !allShown)}
                  className="h-5 w-5 shrink-0 accent-brand-600"
                />
                {t('admin.claude.pickShown', { count: shown.length })}
              </label>
              {picked.size > 0 && (
                <button type="button" onClick={() => change(() => setPicked(new Set()))} className="ml-auto min-h-11 text-brand-600 underline">
                  {t('admin.claude.unpick', { count: picked.size })}
                </button>
              )}
            </div>
            <ul className="max-h-80 overflow-y-auto overscroll-contain">
              {shown.map((p) => (
                <li key={p.id}>
                  <label className={`flex cursor-pointer items-center gap-3 px-3 py-1.5 ${picked.has(p.id) ? 'bg-brand-100/60' : 'hover:bg-sand-100'}`}>
                    <input type="checkbox" checked={picked.has(p.id)} onChange={() => pick([p.id], !picked.has(p.id))} className="h-5 w-5 shrink-0 accent-brand-600" />
                    <Thumb src={p.images?.[0]} size="h-9 w-9 rounded-lg" />
                    <span className="min-w-0 flex-1 text-sm font-semibold">{p.name.uk}</span>
                  </label>
                </li>
              ))}
              {shown.length === 0 && <li className="p-4 text-sm text-sand-700">{t('admin.claude.nobody')}</li>}
            </ul>
          </div>
        </div>
      )}

      <Bar>
        {status === 'copied' ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:pl-2">
            <p className="flex items-center gap-2 text-sm font-bold text-brand-700" role="status">
              <Check size={18} strokeWidth={2.75} className="shrink-0" aria-hidden />
              {t(`admin.claude.copied.${mode}`)}
            </p>
            <Button onClick={onNext}>
              {t('admin.claude.next')}
              <ArrowRight size={18} strokeWidth={2.5} aria-hidden />
            </Button>
          </div>
        ) : (
          <Button onClick={() => void copy()} disabled={!task.trim() || (mode === 'check' && chosen.length === 0)}>
            <ClipboardCopy size={18} strokeWidth={2.25} aria-hidden />
            {mode === 'check' ? t('admin.claude.copy', { count: chosen.length }) : t('admin.claude.copyTask')}
          </Button>
        )}
        {status === 'failed' && <p className="mt-2 text-sm text-red-700">{t('admin.claude.copyError')}</p>}
      </Bar>
    </div>
  )
}

/* ---------- 2. Відповідь ---------- */

interface Chosen {
  plants: PlantChanges[]
  created: { plant: NewPlant; draft: NewPlantDraft }[]
}
type Batch = ReturnType<typeof writeBatch>

/** Записує вибране: зміни в товарах, нові рослини (прихованими) і позначку «застосовано» у відповідях. */
function useApply(products: Product[]) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ plants, created }: Chosen) => {
      // Старі адреси теж зайняті: за ними сторінка знаходить перейменовані рослини
      const used = new Set(products.flatMap((p) => [p.id, p.slug, ...(p.oldSlugs ?? [])]))
      // Рослина й позначки в її відповідях — завжди в одній пачці
      const jobs = [
        ...plants.map(({ product, changes }) => (batch: Batch) => {
          batch.update(doc(db, 'products', product.id), { ...Object.assign({}, ...changes.map((c) => c.patch)), updatedAt: serverTimestamp() })
          const marks = new Map<string, string[]>()
          for (const c of changes) for (const id of c.answers) marks.set(id, [...(marks.get(id) ?? []), c.field])
          for (const [id, fields] of marks) batch.update(doc(db, 'originChecks', id), { applied: arrayUnion(...fields) })
        }),
        ...created.map(({ plant, draft }) => (batch: Batch) => {
          const { id, data } = newProduct(plant, draft, used)
          batch.set(doc(db, 'products', id), { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
          batch.update(doc(db, 'originChecks', plant.answerId), { applied: arrayUnion(CREATED, ...CHANGE_FIELDS) })
        }),
      ]
      for (let i = 0; i < jobs.length; i += 50) {
        const batch = writeBatch(db)
        jobs.slice(i, i + 50).forEach((job) => job(batch))
        await batch.commit()
      }
      return { changed: plants.length, created: created.length }
    },
    onSuccess: () => queryClient.invalidateQueries(),
  })
}

const active = <T extends { hidden: boolean }>(xs: T[]) => xs.filter((x) => !x.hidden)

function AnswerStep({ products, answers, plan }: { products: Product[]; answers: SavedCheck[]; plan: ClaudePlan }) {
  const { t } = useTranslation()
  const save = useSaveOriginChecks()
  const apply = useApply(products)
  const [text, setText] = useState('')
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [drafts, setDrafts] = useState<Record<string, NewPlantDraft>>({})
  const [texts, setTexts] = useState<Record<string, string>>({})
  const rows = useMemo(() => parseAnswer(text), [text])

  const toggle = (keys: string[], on: boolean) => {
    apply.reset()
    setPicked((s) => {
      const next = new Set(s)
      keys.forEach((k) => (on ? next.add(k) : next.delete(k)))
      return next
    })
  }
  const plants = plan.plants.map((g) => ({ ...g, changes: active(g.changes) })).filter((g) => g.changes.length)
  const created = active(plan.created)
  const related = active(plan.related)
  const hidden = [
    ...plan.plants.flatMap((g) =>
      g.changes.filter((c) => c.hidden).map((c) => ({ key: c.key, name: g.product.name.uk, what: `${t(`admin.claude.fields.${c.field}`)}: ${c.to || '—'}` })),
    ),
    ...[...plan.created, ...plan.related].filter((n) => n.hidden).map((n) => ({ key: n.key, name: n.name, what: t('admin.claude.newPlant') })),
  ]

  const names = useMemo(() => new Set(products.map((p) => nameKey(p.name.uk))), [products])
  const draft = (n: NewPlant) => drafts[n.key] ?? draftOf(n)
  const taken = (n: NewPlant) => names.has(nameKey(draft(n).name))
  const keys = [...plants.flatMap((g) => g.changes.map((c) => c.key)), ...created.map((n) => n.key)]
  const allPicked = keys.length > 0 && keys.every((k) => picked.has(k))
  const chosen: Chosen = {
    plants: plants
      .map((g) => ({
        ...g,
        changes: g.changes
          .filter((c) => picked.has(c.key))
          // Опис можна було виправити просто тут
          .map((c) => (c.field === 'description' && texts[c.key] !== undefined ? { ...c, patch: { 'description.uk': texts[c.key].trim() } } : c)),
      }))
      .filter((g) => g.changes.length),
    created: [...created, ...related].filter((n) => picked.has(n.key) && draft(n).name.trim() && !taken(n)).map((plant) => ({ plant, draft: draft(plant) })),
  }
  const newCard = (n: NewPlant) => (
    <NewCard
      key={n.key}
      plant={n}
      draft={draft(n)}
      onDraft={(d) => setDrafts((s) => ({ ...s, [n.key]: d }))}
      taken={taken(n)}
      checked={picked.has(n.key)}
      onCheck={(on) => toggle([n.key], on)}
    />
  )

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <textarea
          rows={3}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            save.reset()
            apply.reset()
          }}
          placeholder={t('admin.claude.paste')}
          aria-label={t('admin.claude.paste')}
          className={FIELD}
        />
        {text.trim() !== '' &&
          (rows.length ? (
            <Button disabled={save.isPending} onClick={() => save.mutate(mergeAnswers(rows, answers), { onSuccess: () => setText('') })}>
              <ClipboardPaste size={18} strokeWidth={2.25} aria-hidden />
              {t('admin.claude.read', { count: rows.length })}
            </Button>
          ) : (
            <p className="text-sm font-semibold text-sunset-600">{t('admin.claude.noTable')}</p>
          ))}
        {save.isError && <p className="text-sm text-red-700">{t('admin.saveError')}</p>}
      </div>

      {apply.isSuccess && (
        <p className="rounded-xl bg-brand-100 p-3 font-bold text-brand-700" role="status">
          {[
            apply.data.changed > 0 && t('admin.claude.doneChanged', { count: apply.data.changed }),
            apply.data.created > 0 && t('admin.claude.doneCreated', { count: apply.data.created }),
          ]
            .filter(Boolean)
            .join(' ')}
        </p>
      )}

      {keys.length === 0 && !text.trim() && (
        <p className="rounded-2xl bg-sand-100 p-4 text-sand-800">{t(answers.length ? 'admin.claude.nothing' : 'admin.claude.empty')}</p>
      )}

      {keys.length > 1 && (
        <label className="flex w-fit cursor-pointer items-center gap-3 px-3.5 font-bold">
          <input type="checkbox" checked={allPicked} onChange={() => toggle(keys, !allPicked)} className="h-5 w-5 shrink-0 accent-brand-600" />
          {t('admin.claude.pickAll')}
        </label>
      )}

      {created.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-display text-xl font-extrabold">{t('admin.claude.newPlants', { count: created.length })}</h2>
          <p className="text-sm text-sand-700">{t('admin.claude.newHint')}</p>
          <ul className="space-y-2">{created.map(newCard)}</ul>
        </section>
      )}

      {plants.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-display text-xl font-extrabold">{t('admin.claude.changes', { count: plants.length })}</h2>
          <ul className="space-y-2">
            {plants.map((g) => (
              <PlantCard key={g.product.id} group={g} picked={picked} onPick={toggle} texts={texts} onText={(k, v) => setTexts((s) => ({ ...s, [k]: v }))} />
            ))}
          </ul>
        </section>
      )}

      {related.length > 0 && (
        <Folded title={t('admin.claude.related', { count: related.length })}>
          <p className="mb-2 text-sm text-sand-700">{t('admin.claude.relatedHint')}</p>
          <ul className="space-y-2">{related.map(newCard)}</ul>
        </Folded>
      )}

      {hidden.length > 0 && (
        <Folded title={t('admin.claude.hidden', { count: hidden.length })}>
          <ul className="divide-y divide-sand-200">
            {hidden.map((h) => (
              <li key={h.key} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block font-bold">{h.name}</span>
                  <span className="line-clamp-2 text-sand-700">{h.what}</span>
                </span>
                <HideButton id={h.key} sig={null} />
              </li>
            ))}
          </ul>
        </Folded>
      )}

      {apply.isError && <p className="text-red-700">{t('admin.saveError')}</p>}
      {chosen.plants.length + chosen.created.length > 0 && (
        <Bar>
          <Button disabled={apply.isPending} onClick={() => apply.mutate(chosen, { onSuccess: () => setPicked(new Set()) })}>
            <Check size={18} strokeWidth={2.75} aria-hidden />
            {apply.isPending
              ? t('admin.import.applying')
              : [
                  chosen.plants.length > 0 && t('admin.claude.applyChanges', { count: chosen.plants.length }),
                  chosen.created.length > 0 && t('admin.claude.applyNew', { count: chosen.created.length }),
                ]
                  .filter(Boolean)
                  .join(' · ')}
          </Button>
        </Bar>
      )}
    </div>
  )
}

/** Рослина, яка вже є: кожна зміна — своя галочка, «Було → Стане» і «Неактуально». */
function PlantCard({
  group: { product: p, changes },
  picked,
  onPick,
  texts,
  onText,
}: {
  group: PlantChanges
  picked: Set<string>
  onPick: (keys: string[], on: boolean) => void
  texts: Record<string, string>
  onText: (key: string, text: string) => void
}) {
  const { t } = useTranslation()
  const keys = changes.map((c) => c.key)
  const all = keys.every((k) => picked.has(k))
  // Пояснення спільне для всіх змін — показуємо один раз, під назвою
  const { note, source } = changes[0]
  const shared = changes.every((c) => c.note === note && c.source === source)
  return (
    <li className={`rounded-2xl border-2 bg-sand-50 p-3 transition-colors ${keys.some((k) => picked.has(k)) ? 'border-brand-600' : 'border-sand-200'}`}>
      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          checked={all}
          onChange={() => onPick(keys, !all)}
          aria-label={t('admin.claude.pickPlant', { name: p.name.uk })}
          className="h-5 w-5 shrink-0 accent-brand-600"
        />
        <Thumb src={p.images?.[0]} size="h-14 w-14 rounded-xl" />
        <div className="min-w-0 flex-1">
          <Link to={`/product/${p.slug}`} className="leading-snug font-bold hover:text-brand-600">
            {p.name.uk}
          </Link>
          {shared && <Why note={note} source={source} />}
        </div>
      </div>
      <ul className="mt-2 divide-y divide-sand-200">
        {changes.map((c) => (
          <li key={c.key} className="py-2.5 last:pb-0">
            <div className="flex items-center gap-3">
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-sm font-bold">
                {/* Одна зміна — досить галочки рослини */}
                {changes.length > 1 && (
                  <input type="checkbox" checked={picked.has(c.key)} onChange={() => onPick([c.key], !picked.has(c.key))} className="h-5 w-5 shrink-0 accent-brand-600" />
                )}
                {t(`admin.claude.fields.${c.field}`)}
              </label>
              <HideButton id={c.key} sig={c.sig} />
            </div>
            <div className={`text-sm ${changes.length > 1 ? 'sm:pl-8' : ''}`}>
              <WasWill change={c} text={texts[c.key]} onText={(v) => onText(c.key, v)} />
              {!shared && <Why note={c.note} source={c.source} />}
            </div>
          </li>
        ))}
      </ul>
    </li>
  )
}

function WasWill({ change: c, text, onText }: { change: Change; text?: string; onText: (v: string) => void }) {
  const { t } = useTranslation()
  const empty = <span className="text-sand-700 italic">{t('admin.claude.blank')}</span>
  return (
    <div className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
      <div className="rounded-xl bg-sand-100 px-3 py-2">
        <span className="block text-xs font-bold text-sand-700">{t('admin.claude.was')}</span>
        {c.from || empty}
      </div>
      <div className="rounded-xl bg-brand-100 px-3 py-2">
        <span className="block text-xs font-bold text-brand-700">{t('admin.claude.will')}</span>
        {c.field === 'description' && c.to ? (
          <textarea
            rows={5}
            value={text ?? c.to}
            onChange={(e) => onText(e.target.value)}
            aria-label={t('admin.claude.fields.description')}
            className="mt-1 w-full rounded-lg border-2 border-brand-500/40 bg-sand-50 px-2.5 py-1.5 focus:border-brand-500 focus:outline-none"
          />
        ) : c.to ? (
          <span className="font-bold">{c.to}</span>
        ) : (
          empty
        )}
      </div>
    </div>
  )
}

/** Нова рослина: назву, ціну й кількість можна виправити просто тут; решта — що про неї знайдено. */
function NewCard({
  plant: n,
  draft,
  onDraft,
  taken,
  checked,
  onCheck,
}: {
  plant: NewPlant
  draft: NewPlantDraft
  onDraft: (d: NewPlantDraft) => void
  taken: boolean
  checked: boolean
  onCheck: (on: boolean) => void
}) {
  const { t } = useTranslation()
  const here = useHere()
  const info = [
    n.origin ? t(`admin.fields.origins.${n.origin}`) : '',
    n.origin === 'natural' ? n.habitat : n.parents.join(' × '),
    n.breeder && `${t('admin.claude.fields.breeder')}: ${n.breeder}`,
    n.aliases.length > 0 && `${t('admin.claude.fields.aliases')}: ${n.aliases.join(', ')}`,
  ].filter(Boolean)
  const params = new URLSearchParams({ category: PLANT_CATEGORY, name: draft.name })
  if (n.origin) params.set('origin', n.origin)
  n.parents.forEach((p, i) => params.set(`p${i + 1}`, p))
  if (n.habitat) params.set('habitat', n.habitat)
  if (n.breeder) params.set('breeder', n.breeder)
  if (n.aliases.length) params.set('aliases', n.aliases.join(', '))
  const input = 'h-11 w-full rounded-xl border-2 border-sand-200 bg-sand-50 px-3 font-semibold focus:border-brand-500 focus:outline-none'
  return (
    <li className={`flex items-start gap-3 rounded-2xl border-2 bg-sand-50 p-3 transition-colors ${checked ? 'border-brand-600' : 'border-dashed border-sand-300'}`}>
      <input
        type="checkbox"
        checked={checked}
        onChange={() => onCheck(!checked)}
        aria-label={t('admin.claude.pickPlant', { name: draft.name })}
        className="mt-3 h-5 w-5 shrink-0 accent-brand-600"
      />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_7.5rem_6rem]">
          <input value={draft.name} onChange={(e) => onDraft({ ...draft, name: e.target.value })} aria-label={t('admin.claude.fields.name')} className={`${input} col-span-2 sm:col-span-1`} />
          <Unit unit={t('admin.claude.uah')}>
            <input
              inputMode="decimal"
              value={draft.price}
              onChange={(e) => onDraft({ ...draft, price: e.target.value })}
              aria-label={t('admin.claude.fields.price')}
              placeholder="0"
              className={`${input} pr-11`}
            />
          </Unit>
          <Unit unit={t('admin.claude.pcs')}>
            <input
              inputMode="numeric"
              value={draft.stock}
              onChange={(e) => onDraft({ ...draft, stock: e.target.value })}
              aria-label={t('admin.claude.fields.stock')}
              placeholder="0"
              className={`${input} pr-10`}
            />
          </Unit>
        </div>
        {taken && <p className="text-sm font-semibold text-sunset-600">{t('admin.claude.taken')}</p>}
        {info.length > 0 && <p className="text-sm">{info.join(' · ')}</p>}
        {n.base && (
          <p className="text-sm text-sand-700">
            {n.parents[0]} — {lineageText(n.base)}
          </p>
        )}
        {n.description && <p className="line-clamp-3 text-sm text-sand-700">{n.description}</p>}
        <Why note={n.note} source={n.source} />
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/admin/products/new?${params}`}
            state={{ from: here }}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-sand-200 px-3 text-xs font-bold text-sand-800 transition-colors hover:bg-sand-300"
          >
            <Pencil size={14} strokeWidth={2.5} aria-hidden />
            {t('admin.claude.openForm')}
          </Link>
          <HideButton id={n.key} sig={n.sig} />
        </div>
      </div>
    </li>
  )
}

const Unit = ({ unit, children }: { unit: string; children: ReactNode }) => (
  <span className="relative block">
    {children}
    <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-sand-700">{unit}</span>
  </span>
)

/** «Неактуально» — більше не показувати цю пропозицію (зміниться — з'явиться знову); sig = null — повернути. */
function HideButton({ id, sig }: { id: string; sig: string | null }) {
  const { t } = useTranslation()
  const set = useSetFixDismissal()
  const back = sig === null
  const Icon = back ? RotateCcw : EyeOff
  return (
    <button
      type="button"
      disabled={set.isPending}
      title={t(back ? 'admin.claude.restoreHint' : 'admin.claude.hideHint')}
      onClick={() => set.mutate({ id, sig })}
      className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-sand-200 px-3 text-xs font-bold text-sand-800 transition-colors hover:bg-sand-300 disabled:opacity-50"
    >
      <Icon size={14} strokeWidth={2.5} aria-hidden />
      {t(back ? 'admin.claude.restore' : 'admin.claude.hide')}
    </button>
  )
}

/** Чому так: примітка й посилання на джерело. */
function Why({ note, source }: { note: string; source: string }) {
  if (!note && !source) return null
  const links = source.split(/[\s,;]+/).filter((s) => /^https?:\/\/[^/]+/.test(s))
  return (
    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-sand-700">
      {note && <span>{note}</span>}
      {links.map((url) => (
        <a key={url} href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-brand-600 underline">
          <ExternalLink size={12} strokeWidth={2.5} aria-hidden />
          {url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]}
        </a>
      ))}
      {!links.length && source && <span>{source}</span>}
    </p>
  )
}

const Folded = ({ title, children }: { title: string; children: ReactNode }) => (
  <details className="rounded-2xl bg-sand-100 p-3">
    <summary className="cursor-pointer font-bold text-sand-800">{title}</summary>
    <div className="mt-3">{children}</div>
  </details>
)

const Thumb = ({ src, size }: { src?: string; size: string }) =>
  src ? (
    <SmallImage src={src} alt="" className={`${size} shrink-0 object-cover`} />
  ) : (
    <span className={`${size} flex shrink-0 items-center justify-center bg-sand-200 text-sand-700`} aria-hidden>
      <Sprout size={18} strokeWidth={2} />
    </span>
  )

/** Головна кнопка кроку завжди під рукою: телефон — смуга над нижнім меню, комп'ютер — плаваюча внизу. */
const Bar = ({ children }: { children: ReactNode }) => (
  <div className="sticky bottom-[var(--bottom-nav-h,0px)] z-30 -mx-4 border-t-2 border-sand-200 bg-sand-100/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:bottom-4 sm:mr-0 sm:ml-auto sm:w-fit sm:rounded-2xl sm:border-2 sm:bg-sand-50/95 sm:p-2 sm:shadow-lg">
    {children}
  </div>
)
