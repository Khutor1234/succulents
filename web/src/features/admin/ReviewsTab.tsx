import { useRemembered } from '../../app/remember'
import { collection, deleteDoc, doc, onSnapshot, orderBy, query, type Timestamp } from 'firebase/firestore'
import { MessageCircle, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { RowsSkeleton } from '../../shared/Skeleton'
import { db } from '../../firebase/config'
import { Attachment } from './ChatsPage'
import { LevelTag, useCustomerLevels } from './customerLevels'
import { chatHref, type ChatMessage } from './chats'

/** Відгук покупця з Telegram (бот просить після «Виконане»; functions/src/telegramBot.ts) — reviews/{orderId} */
interface Review {
  id: string
  orderId: string
  orderNumber: string
  chatId: number
  name: string
  rating: number
  text: string
  photos: string[]
  attachments?: ChatMessage['attachments']
  at?: Timestamp
}

function useReviews() {
  const [reviews, setReviews] = useState<Review[] | null>(null)
  useEffect(
    () =>
      onSnapshot(
        query(collection(db, 'reviews'), orderBy('at', 'desc')),
        (snap) => setReviews(snap.docs.map((d) => ({ id: d.id, photos: [], text: '', ...d.data() }) as unknown as Review)),
        () => setReviews([]),
      ),
    [],
  )
  return reviews
}

/** «Покупці» → «Відгуки»: середня оцінка й усі відгуки, новіші вгорі */
export function ReviewsTab() {
  const { t } = useTranslation()
  const reviews = useReviews()
  const { ofChat } = useCustomerLevels()
  const count = useRemembered('reviews', reviews?.length)
  const [failed, setFailed] = useState(false)
  // Список оновиться сам (onSnapshot). Сам текст покупця лишається в листуванні («Чати»)
  const remove = (r: Review) => {
    if (!window.confirm(t('admin.reviews.deleteConfirm', { name: r.name, number: r.orderNumber }))) return
    setFailed(false)
    deleteDoc(doc(db, 'reviews', r.id)).catch(() => setFailed(true))
  }
  if (!reviews) return count === 0 ? null : <RowsSkeleton boxed avatar={false} count={Math.min(count ?? 3, 5)} />
  if (!reviews.length) return <p className="rounded-2xl bg-sand-100 p-4 text-sand-700">{t('admin.reviews.empty')}</p>
  const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
  return (
    <section className="space-y-3">
      <p className="rounded-2xl bg-sand-100 p-4 font-bold">
        <span className="text-2xl text-brand-600">{avg.toFixed(1).replace('.', ',')}</span> ⭐ · {t('admin.reviews.count', { count: reviews.length })}
      </p>
      {failed && <p className="font-bold text-red-700">{t('admin.saveError')}</p>}
      {reviews.map((r) => (
        <article key={r.id} className="rounded-2xl border-2 border-sand-200 p-4">
          <div className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-lg" aria-label={t('admin.reviews.stars', { count: r.rating })}>
              {'⭐'.repeat(r.rating)}
              <span className="opacity-25">{'⭐'.repeat(5 - r.rating)}</span>
            </span>
            <span className="font-bold">{r.name}</span>
            <LevelTag level={ofChat(r.chatId)} />
            <Link to={`/admin/orders?order=${r.orderId}`} className="text-sm font-bold text-brand-600 underline">
              {r.orderNumber}
            </Link>
            <span className="ml-auto text-xs text-sand-700">
              {r.at?.toDate().toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' })}
            </span>
          </div>
          {r.text ? <p className="break-words whitespace-pre-line">{r.text}</p> : <p className="text-sm text-sand-700 italic">{t('admin.reviews.noText')}</p>}
          {r.photos.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {r.photos.map((url) => (
                <a key={url} href={url} target="_blank" rel="noopener noreferrer">
                  <img src={url} alt="" className="size-24 rounded-xl object-cover" />
                </a>
              ))}
            </div>
          )}
          {r.attachments?.map((a) => (
            <div key={a.url} className="mt-2">
              <Attachment a={a} />
            </div>
          ))}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4">
            <Link to={chatHref(r.chatId, r.orderId)} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-bold text-brand-600 hover:underline">
              <MessageCircle size={16} strokeWidth={2.25} aria-hidden />
              {t('admin.reviews.reply')}
            </Link>
            <button type="button" onClick={() => remove(r)} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-bold text-red-700 hover:underline">
              <Trash2 size={16} strokeWidth={2.25} aria-hidden />
              {t('admin.reviews.delete')}
            </button>
          </div>
        </article>
      ))}
    </section>
  )
}
