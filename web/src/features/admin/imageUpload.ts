import { connectStorageEmulator, deleteObject, getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage'
import { app, emulatorHost, useEmulators } from '../../firebase/config'
import { THUMB_QUALITY, THUMB_SIDE, thumbPath } from '../../lib/thumbs'

// Сховище фото потрібне лише адмінці й «Моїй колекції» — тому створюємо його тут, а не в загальному коді сайту.
const storage = getStorage(app)
if (useEmulators) connectStorageEmulator(storage, emulatorHost, 9199)

const MAX_SIDE = 1200
const UPLOAD_META = { contentType: 'image/webp', cacheControl: 'public, max-age=31536000, immutable' }

/** Зменшує фото до `side` px по довшій стороні і конвертує у WebP — так сторінки вантажаться швидше. */
async function resizeToWebp(bitmap: ImageBitmap, side: number, quality: number, type = 'image/webp'): Promise<Blob> {
  const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality))
  canvas.width = canvas.height = 0
  if (!blob) throw new Error('toBlob failed')
  return blob
}

export function uploadProductImage(file: File): Promise<string> {
  return uploadImage(file, 'products')
}

/** Заставка статті блогу — у власній теці сховища. */
export function uploadBlogCover(file: File): Promise<string> {
  return uploadImage(file, 'blog')
}

async function uploadImage(file: File, folder: 'products' | 'blog'): Promise<string> {
  const bitmap = await createImageBitmap(file)
  try {
    const path = `${folder}/${crypto.randomUUID()}.webp`
    const fileRef = ref(storage, path)
    await uploadBytes(fileRef, await resizeToWebp(bitmap, MAX_SIDE, 0.85), UPLOAD_META)
    // Фото товару — ще й маленька копія для карток (картка не вантажить велике фото)
    if (folder === 'products') await uploadBytes(ref(storage, thumbPath(path)), await resizeToWebp(bitmap, THUMB_SIDE, THUMB_QUALITY), UPLOAD_META)
    return getDownloadURL(fileRef)
  } finally {
    bitmap.close()
  }
}

/**
 * Фото рослин для покупця в Telegram (картка замовлення → «Надіслати»): JPEG до 1600 px у orders/<id>/out/.
 * JPEG, а не WebP — Telegram показує WebP як наліпку, а не як фото.
 */
export async function uploadOrderPhoto(file: File, orderId: string): Promise<string> {
  const bitmap = await createImageBitmap(file)
  try {
    const fileRef = ref(storage, `orders/${orderId}/out/${crypto.randomUUID()}.jpg`)
    await uploadBytes(fileRef, await resizeToWebp(bitmap, 1600, 0.88, 'image/jpeg'), { contentType: 'image/jpeg' })
    return getDownloadURL(fileRef)
  } finally {
    bitmap.close()
  }
}

/**
 * Фото рослини в колекції покупця — у його власну теку. Малюємо заново, тож прихованих даних з телефона (зокрема місця зйомки) у файлі немає.
 * Повертає адресу без початку («collections%2F…?alt=media&token=…») — саме її зберігаємо в базі (див. photoUrl у collection/api.ts).
 */
export async function uploadCollectionPhoto(file: File, uid: string): Promise<string> {
  const bitmap = await createImageBitmap(file)
  try {
    const fileRef = ref(storage, `collections/${uid}/${crypto.randomUUID()}.webp`)
    await uploadBytes(fileRef, await resizeToWebp(bitmap, 1000, 0.82), UPLOAD_META)
    return (await getDownloadURL(fileRef)).split('/o/')[1]
  } finally {
    bitmap.close()
  }
}

/** Прибрати фото, яке вже не потрібне. Не вийшло — не страшно: воно лишиться в сховищі, але ніде не показується */
export async function deleteCollectionPhoto(photo: string) {
  const path = decodeURIComponent(photo.split('?')[0])
  if (path.startsWith('collections/')) await deleteObject(ref(storage, path)).catch(() => undefined)
}
