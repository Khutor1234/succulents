import { Camera, ChevronDown, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ImageCropper } from '../../shared/ImageCropper'
import { Button, Input, Textarea } from '../../shared/ui'
import { useDeletePlant, useSavePlant, type CollectionPlant, type PlantInput } from './api'
import { Dialog } from './Dialog'
import { PlantPhoto } from './PlantGrid'
import { TraitsEditor } from './TraitsEditor'

const EMPTY: PlantInput = { name: '', photo: '', note: '', qty: 1, acquired: '', traits: {} }

/** Додати рослину (plant не передано) або змінити наявну: фото, назва, кількість, дата, нотатка, особливості */
export function PlantForm({ uid, plant, onClose }: { uid: string; plant?: CollectionPlant; onClose: () => void }) {
  const { t } = useTranslation()
  const save = useSavePlant(uid)
  const remove = useDeletePlant(uid)
  const [v, setV] = useState<PlantInput>(() => {
    const { name, photo, note, qty, acquired, traits } = plant ?? EMPTY
    return { name, photo, note, qty, acquired, traits }
  })
  const set = (patch: Partial<PlantInput>) => setV((old) => ({ ...old, ...patch }))
  // Вибране фото → обрізання → нове фото (у сховище йде лише після «Зберегти»)
  const [picked, setPicked] = useState<File | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview)
    },
    [preview],
  )
  const busy = save.isPending || remove.isPending
  const hasOwnPhoto = !!file || !!v.photo

  function submit(e: FormEvent) {
    e.preventDefault()
    const name = v.name.trim()
    if (!name || busy) return
    const qty = Math.min(999, Math.max(1, Math.round(v.qty) || 1))
    save.mutate({ plant, file, values: { ...v, name, note: v.note.trim(), qty } }, { onSuccess: onClose })
  }

  return (
    <Dialog title={plant ? t('collection.editTitle') : t('collection.add')} onClose={onClose} busy={busy}>
      {picked && (
        <ImageCropper
          file={picked}
          aspect={1}
          onCancel={() => setPicked(null)}
          onDone={(f) => {
            setFile(f)
            setPicked(null)
          }}
        />
      )}
      <form onSubmit={submit} className="space-y-4">
        <div className="flex items-center gap-4">
          {preview ? (
            <img src={preview} alt="" className="h-28 w-28 shrink-0 rounded-2xl object-cover" />
          ) : (
            <PlantPhoto plant={{ photo: v.photo, shopImage: plant?.shopImage }} className="h-28 w-28 shrink-0 rounded-2xl" />
          )}
          <div className="flex min-w-0 flex-col items-start gap-1">
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-sand-200 px-4 font-bold hover:bg-sand-300 has-focus-visible:ring-4 has-focus-visible:ring-brand-500/40">
              <Camera size={18} strokeWidth={2.25} aria-hidden />
              {hasOwnPhoto || plant?.shopImage ? t('collection.changePhoto') : t('collection.addPhoto')}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  setPicked(e.target.files?.[0] ?? null)
                  e.target.value = ''
                }}
              />
            </label>
            {hasOwnPhoto && (
              <button
                type="button"
                onClick={() => {
                  setFile(null)
                  set({ photo: '' })
                }}
                className="min-h-10 px-1 text-left text-sm font-bold text-sand-700 hover:underline"
              >
                {plant?.shopImage ? t('collection.shopPhoto') : t('collection.removePhoto')}
              </button>
            )}
          </div>
        </div>
        <Input label={t('collection.name')} value={v.name} maxLength={120} required placeholder="Echeveria 'Lola'" onChange={(e) => set({ name: e.target.value })} />
        <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-4">
          <Input label={t('collection.acquired')} type="date" value={v.acquired} min="1950-01-01" max="2100-01-01" onChange={(e) => set({ acquired: e.target.value })} />
          <Input
            label={t('collection.qty')}
            type="number"
            inputMode="numeric"
            min={1}
            max={999}
            value={v.qty || ''}
            onChange={(e) => set({ qty: Number(e.target.value) })}
          />
        </div>
        <Textarea
          label={t('collection.note')}
          rows={3}
          maxLength={1000}
          value={v.note}
          placeholder={t('collection.notePlaceholder')}
          onChange={(e) => set({ note: e.target.value })}
        />
        <details className="group rounded-2xl border-2 border-sand-200">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 font-bold [&::-webkit-details-marker]:hidden">
            {t('traits.title')}
            <ChevronDown size={20} strokeWidth={2.25} className="text-sand-700 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <div className="px-4 pt-1 pb-4">
            <TraitsEditor value={v.traits} onChange={(traits) => set({ traits })} />
          </div>
        </details>
        {(save.isError || remove.isError) && <p className="text-sm font-bold text-red-700">{t('admin.saveError')}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button type="submit" disabled={!v.name.trim() || busy} className="flex-1">
            {save.isPending ? t('admin.saving') : t('admin.save')}
          </Button>
          {plant && (
            <button
              type="button"
              disabled={busy}
              onClick={() => window.confirm(t('collection.deleteConfirm', { name: plant.name })) && remove.mutate(plant, { onSuccess: onClose })}
              className="inline-flex min-h-11 items-center gap-1.5 px-2 font-bold text-red-700 hover:underline disabled:opacity-40"
            >
              <Trash2 size={18} strokeWidth={2.25} aria-hidden />
              {t('collection.delete')}
            </button>
          )}
        </div>
      </form>
    </Dialog>
  )
}
