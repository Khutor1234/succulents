import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { arrayRemove, arrayUnion, deleteField, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { Ban, Check, CheckCircle2, CircleDollarSign, CornerDownRight, Inbox, MessageCircle, Package, Pencil, Plus, Trash2, Truck, type LucideIcon } from 'lucide-react'
import { Fragment, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useRemembered } from '../../app/remember'
import { db } from '../../firebase/config'
import { fillText, flowDef, FLOW_IDS, FLOW_LIMITS, FLOW_STAGES, FLOW_VARS, isLink, parseFlow, parseMessage, SELLER_BUTTONS, varsIn, type FlowMessage, type FlowMessageId, type FlowStage, type FlowVar, type OwnButton } from '../../lib/botFlow'
import { Button } from '../../shared/ui'
import { SETTINGS_BOX } from './SettingsField'

const STAGE_ICON: Record<FlowStage, LucideIcon> = {
  new: Inbox,
  confirmed: CheckCircle2,
  paid: CircleDollarSign,
  shipped: Truck,
  done: Package,
  cancelled: Ban,
  other: MessageCircle,
}
/** Головний шлях; скасування й «решта» — осторонь */
const MAIN: FlowStage[] = FLOW_STAGES.filter((s) => s !== 'cancelled' && s !== 'other')

// tgSettings/flow — лише те, що змінила власниця; решта — тексти за замовчуванням з lib/botFlow.ts. Бот читає той самий запис
const flowRef = () => doc(db, 'tgSettings', 'flow')
const KEY = ['tgSettings', 'flow']

function useFlow() {
  const { data } = useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const raw = (await getDoc(flowRef())).data() ?? {}
      return { messages: raw.messages ?? {}, sellerOff: raw.sellerOff ?? [] }
    },
  })
  const known = useRemembered('botFlow', data)
  return { flow: parseFlow(known), ready: !!data }
}

function useSaveFlow() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (patch: Record<string, unknown>) => setDoc(flowRef(), { ...patch, updatedAt: serverTimestamp() }, { merge: true }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  })
}

/**
 * «Замовлення → Шлях покупця» (прохання власниці 20.12.2026): етапи замовлення згори вниз, на кожному — що бот пише покупцю,
 * з якими кнопками і що вони роблять. Тексти, підписи й набір кнопок можна змінити, повідомлення — вимкнути, додати свої кнопки.
 */
export function FlowPage() {
  const { t } = useTranslation()
  const { flow, ready } = useFlow()
  const save = useSaveFlow()
  const [editing, setEditing] = useState<FlowMessageId | null>(null)
  return (
    <div>
      <p className="text-sand-700">{t('flow.hint')}</p>

      {/* Уся дорога одним рядком; натиснули — до цього етапу. На телефоні її видно лінією зліва від етапів */}
      <nav aria-label={t('flow.title')} className="mt-5 hidden sm:block">
        <ol className="flex">
          {MAIN.map((s, i) => {
            const Icon = STAGE_ICON[s]
            return (
              <li key={s} className="relative flex-1">
                {i > 0 && <span className="absolute top-6 right-1/2 left-[-50%] border-t-2 border-brand-500" aria-hidden />}
                <a href={`#flow-${s}`} onClick={(e) => jump(e, s)} className="group relative flex flex-col items-center gap-1.5 text-center text-sm font-bold">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-brand-500 bg-sand-50 text-brand-600 transition-colors group-hover:bg-brand-100">
                    <Icon size={20} strokeWidth={2} aria-hidden />
                  </span>
                  {t(`flow.stage.${s}`)}
                </a>
              </li>
            )
          })}
        </ol>
      </nav>

      <ol className="mt-6">
        {FLOW_STAGES.map((s) => {
          const Icon = STAGE_ICON[s]
          const main = MAIN.includes(s)
          const last = s === MAIN.at(-1)
          return (
            <li key={s} id={`flow-${s}`} className="relative scroll-mt-24 pb-8 sm:pl-16">
              {main && !last && <span className="absolute top-12 bottom-0 left-[23px] hidden border-l-2 border-brand-500 sm:block" aria-hidden />}
              <div className="flex items-center gap-3 sm:min-h-12">
                <span
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 bg-sand-50 sm:absolute sm:top-0 sm:left-0 ${main ? 'border-brand-500 text-brand-600' : 'border-dashed border-sand-300 text-sand-700'}`}
                >
                  <Icon size={20} strokeWidth={2} aria-hidden />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-xl leading-tight font-extrabold text-brand-600">{t(`flow.stage.${s}`)}</h2>
                  <p className="text-sm text-sand-700">{t(`flow.start.${s}`)}</p>
                </div>
              </div>
              <div className="mt-3 grid items-start gap-4 lg:grid-cols-2">
                {FLOW_IDS.filter((id) => flowDef(id).stage === s).map((id) => (
                  <MessageCard
                    key={id}
                    id={id}
                    saved={flow.messages[id]}
                    ready={ready}
                    editing={editing === id}
                    onEdit={() => setEditing(id)}
                    onClose={() => setEditing(null)}
                  />
                ))}
              </div>
              {SELLER_BUTTONS[s] && (
                <div className="mt-4">
                  <p className="text-sm font-bold">{t('flow.seller')}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {SELLER_BUTTONS[s].map((b) => {
                      const key = `${s}.${b.id}`
                      const on = !flow.sellerOff.includes(key)
                      return (
                        <button
                          key={key}
                          type="button"
                          aria-pressed={on}
                          disabled={!ready || save.isPending}
                          title={t(on ? 'flow.turnOff' : 'flow.turnOn')}
                          onClick={() => save.mutate({ sellerOff: on ? arrayUnion(key) : arrayRemove(key) })}
                          className={`min-h-10 rounded-xl border-2 px-3 text-sm font-bold ${on ? 'border-sand-300 bg-sand-50 hover:bg-sand-200' : 'border-dashed border-sand-300 text-sand-700 line-through'}`}
                        >
                          {b.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ol>
      {save.isError && <p className="font-bold text-red-700">{t('admin.saveError')}</p>}
    </div>
  )
}

function jump(e: React.MouseEvent, stage: FlowStage) {
  e.preventDefault()
  document.getElementById(`flow-${stage}`)?.scrollIntoView({ behavior: 'smooth' })
}

/** Текст, як його побачить покупець: дані — приклад, *жирне* — жирним */
function Preview({ text }: { text: string }) {
  const filled = fillText(text, FLOW_VARS, (s) => s, (s) => `\u0001${s}\u0001`)
  return (
    <p className="text-[15px] leading-snug break-words whitespace-pre-line">
      {filled.split('\u0001').map((part, i) => (i % 2 ? <b key={i}>{part}</b> : <Fragment key={i}>{part}</Fragment>))}
    </p>
  )
}

function MessageCard({
  id,
  saved,
  ready,
  editing,
  onEdit,
  onClose,
}: {
  id: FlowMessageId
  saved: FlowMessage
  ready: boolean
  editing: boolean
  onEdit: () => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState<FlowMessage | null>(null)
  const m = (editing && draft) || saved
  const def = flowDef(id)
  return (
    <article className={`min-w-0 rounded-2xl border-2 bg-sand-50 p-4 ${editing ? 'border-brand-500' : 'border-sand-200'}`}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="pt-1 leading-snug font-bold">
          {def.after && <CornerDownRight size={16} strokeWidth={2.25} className="mr-1 inline text-sand-700" aria-hidden />}
          {t(`flow.when.${id}`)}
          {!m.on && <span className="ml-2 rounded-full bg-sand-200 px-2 py-0.5 text-xs whitespace-nowrap text-sand-700">{t('flow.off')}</span>}
        </h3>
        {!editing && (
          <button
            type="button"
            disabled={!ready}
            onClick={() => {
              setDraft(saved)
              onEdit()
            }}
            aria-label={`${t('flow.edit')}: ${t(`flow.when.${id}`)}`}
            title={t('flow.edit')}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-brand-600 hover:bg-sand-200"
          >
            <Pencil size={18} strokeWidth={2.25} aria-hidden />
          </button>
        )}
      </div>
      <div className={`mt-2 max-w-md ${m.on ? '' : 'opacity-50'} ${ready ? '' : 'invisible'}`}>
        <div className="rounded-2xl rounded-bl-md bg-brand-100 px-3.5 py-2.5">
          <Preview text={m.text} />
        </div>
        <div className="mt-1.5 space-y-1.5">
          {id === 'review' && <BotButton label="1⭐   2⭐   3⭐   4⭐   5⭐" does={t('flow.does.stars')} />}
          {(def.buttons ?? []).map((b) => m.buttons[b.id].on && <BotButton key={b.id} label={m.buttons[b.id].label} does={t(`flow.does.${b.id}`)} />)}
          {m.own.map((b) => (
            <BotButton key={b.id} label={b.label || '…'} does={b.kind === 'link' ? t('flow.opens', { link: b.value || '…' }) : t('flow.answers', { text: b.value || '…' })} />
          ))}
        </div>
      </div>
      {editing && draft && <Editor id={id} draft={draft} saved={saved} onChange={setDraft} onClose={onClose} />}
    </article>
  )
}

/** Кнопка під повідомленням бота і що станеться, коли покупець її натисне */
function BotButton({ label, does }: { label: string; does: string }) {
  return (
    <div className="rounded-xl border-2 border-brand-500 px-3 py-1.5 text-center">
      <p className="text-sm font-bold break-words text-brand-600">{label}</p>
      <p className="line-clamp-2 text-xs break-words text-sand-700">{does}</p>
    </div>
  )
}

const newId = () => Math.random().toString(36).slice(2, 8).padEnd(6, '0')

function Editor({
  id,
  draft,
  saved,
  onChange,
  onClose,
}: {
  id: FlowMessageId
  draft: FlowMessage
  saved: FlowMessage
  onChange: (m: FlowMessage) => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  const def = flowDef(id)
  const save = useSaveFlow()
  const area = useRef<HTMLTextAreaElement>(null)
  const set = (patch: Partial<FlowMessage>) => onChange({ ...draft, ...patch })
  const setOwn = (i: number, patch: Partial<OwnButton>) => set({ own: draft.own.map((b, j) => (j === i ? { ...b, ...patch } : b)) })

  const allowed: string[] = def.vars
  const used = [draft.text, ...draft.own.filter((b) => b.kind === 'reply').map((b) => b.value)]
  const unknown = used.flatMap(varsIn).filter((v) => !allowed.includes(v))
  const missing = (def.need ?? []).filter((v) => !varsIn(draft.text).includes(v))
  const badOwn = draft.own.some((b) => !b.label.trim() || !b.value.trim() || (b.kind === 'link' && !isLink(b.value.trim())))
  const noLabel = (def.buttons ?? []).some((b) => !draft.buttons[b.id].label.trim())
  const changed = JSON.stringify(draft) !== JSON.stringify(saved)
  const initial = parseMessage(id, undefined)

  const insert = (v: FlowVar) => {
    const el = area.current
    const at = el?.selectionStart ?? draft.text.length
    const end = el?.selectionEnd ?? at
    const token = `{${v}}`
    set({ text: draft.text.slice(0, at) + token + draft.text.slice(end) })
    requestAnimationFrame(() => {
      el?.focus()
      el?.setSelectionRange(at + token.length, at + token.length)
    })
  }

  return (
    <div className="mt-4 space-y-4 border-t-2 border-sand-200 pt-4">
      {def.locked ? (
        <p className="text-sm text-sand-700">{t('flow.locked')}</p>
      ) : (
        <label className="flex min-h-10 cursor-pointer items-center gap-2.5 font-bold">
          <input type="checkbox" checked={draft.on} onChange={(e) => set({ on: e.target.checked })} className="h-5 w-5 accent-brand-600" />
          {t('flow.send')}
        </label>
      )}
      <div>
        <label className="block">
          <span className="block text-sm font-bold">{t('flow.text')}</span>
          <span className={`mt-1 ${SETTINGS_BOX}`}>
            <textarea
              ref={area}
              value={draft.text}
              maxLength={FLOW_LIMITS.text}
              onChange={(e) => set({ text: e.target.value })}
              className="field-sizing-content block min-h-24 w-full resize-none bg-transparent px-3 py-2 text-base focus:outline-none"
            />
          </span>
        </label>
        {def.vars.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-sm text-sand-700">{t('flow.insert')}</span>
            {def.vars.map((v) => (
              <button key={v} type="button" onClick={() => insert(v)} className="min-h-9 rounded-full bg-sand-200 px-3 text-sm font-bold hover:bg-sand-300">
                {t(`flow.var.${v}`)}
              </button>
            ))}
          </div>
        )}
        <p className="mt-2 text-xs text-sand-700">{t('flow.textHint')}</p>
      </div>

      {(def.buttons || def.own) && (
        <div className="space-y-2">
          <p className="text-sm font-bold">{t('flow.buttons')}</p>
          {(def.buttons ?? []).map((b) => {
            const v = draft.buttons[b.id]
            const change = (patch: Partial<typeof v>) => set({ buttons: { ...draft.buttons, [b.id]: { ...v, ...patch } } })
            return (
              <div key={b.id} className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={v.on}
                  disabled={b.locked}
                  title={b.locked ? t('flow.lockedButton') : undefined}
                  onChange={(e) => change({ on: e.target.checked })}
                  aria-label={`${t('flow.showButton')}: ${b.label}`}
                  className="h-5 w-5 shrink-0 accent-brand-600 disabled:opacity-50"
                />
                <span className={`flex-1 ${SETTINGS_BOX}`}>
                  <input
                    value={v.label}
                    maxLength={FLOW_LIMITS.label}
                    onChange={(e) => change({ label: e.target.value })}
                    aria-label={`${t('flow.label')}: ${b.label}`}
                    className="w-full min-w-0 bg-transparent px-3 py-2 text-base focus:outline-none"
                  />
                </span>
              </div>
            )
          })}
          {draft.own.map((b, i) => (
            <div key={b.id} className="space-y-2 rounded-xl border-2 border-sand-200 p-3">
              <div className="flex items-center gap-2">
                <span className={`flex-1 ${SETTINGS_BOX}`}>
                  <input
                    value={b.label}
                    maxLength={FLOW_LIMITS.label}
                    placeholder={t('flow.ownLabel')}
                    aria-label={t('flow.ownLabel')}
                    onChange={(e) => setOwn(i, { label: e.target.value })}
                    className="w-full min-w-0 bg-transparent px-3 py-2 text-base focus:outline-none"
                  />
                </span>
                <button
                  type="button"
                  onClick={() => set({ own: draft.own.filter((_, j) => j !== i) })}
                  aria-label={t('flow.removeOwn')}
                  title={t('flow.removeOwn')}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-red-700 hover:bg-red-50"
                >
                  <Trash2 size={18} strokeWidth={2.25} aria-hidden />
                </button>
              </div>
              <div className="flex w-fit rounded-xl bg-sand-200 p-1" role="radiogroup" aria-label={t('flow.kind')}>
                {(['reply', 'link'] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    role="radio"
                    aria-checked={b.kind === kind}
                    onClick={() => setOwn(i, { kind })}
                    className={`min-h-9 rounded-lg px-3 text-sm font-bold ${b.kind === kind ? 'bg-sand-50 text-ink shadow-sm' : 'text-sand-700'}`}
                  >
                    {t(`flow.kinds.${kind}`)}
                  </button>
                ))}
              </div>
              <span className={SETTINGS_BOX}>
                <textarea
                  value={b.value}
                  maxLength={FLOW_LIMITS.text}
                  rows={b.kind === 'link' ? 1 : 2}
                  placeholder={t(`flow.value.${b.kind}`)}
                  aria-label={t(`flow.value.${b.kind}`)}
                  onChange={(e) => setOwn(i, { value: e.target.value })}
                  className="field-sizing-content block w-full resize-none bg-transparent px-3 py-2 text-base focus:outline-none"
                />
              </span>
            </div>
          ))}
          {def.own && draft.own.length < FLOW_LIMITS.own && (
            <button
              type="button"
              onClick={() => set({ own: [...draft.own, { id: newId(), label: '', kind: 'reply', value: '' }] })}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand-500 font-bold text-brand-600 hover:bg-brand-50"
            >
              <Plus size={18} strokeWidth={2.25} aria-hidden />
              {t('flow.addOwn')}
            </button>
          )}
        </div>
      )}

      {unknown.length > 0 && <p className="text-sm text-red-700">{t('flow.unknown', { name: `{${unknown[0]}}` })}</p>}
      {missing.length > 0 && <p className="text-sm text-red-700">{t('flow.missing', { name: t(`flow.var.${missing[0]}`) })}</p>}
      {badOwn && <p className="text-sm text-red-700">{t('flow.badOwn')}</p>}
      {save.isError && <p className="text-sm font-bold text-red-700">{t('admin.saveError')}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          onClick={() => save.mutate({ messages: { [id]: parseMessage(id, draft) } }, { onSuccess: onClose })}
          disabled={!changed || save.isPending || !draft.text.trim() || unknown.length > 0 || missing.length > 0 || badOwn || noLabel}
        >
          <Check size={18} strokeWidth={2.25} aria-hidden />
          {t('flow.save')}
        </Button>
        <Button variant="secondary" onClick={onClose}>
          {t('admin.cancel')}
        </Button>
        {JSON.stringify(saved) !== JSON.stringify(initial) && (
          <button
            type="button"
            onClick={() => save.mutate({ messages: { [id]: deleteField() } }, { onSuccess: onClose })}
            className="min-h-11 px-2 text-sm font-bold text-brand-600 hover:underline"
          >
            {t('flow.reset')}
          </button>
        )}
      </div>
    </div>
  )
}
