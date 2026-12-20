import { signInWithEmailAndPassword } from 'firebase/auth'
import { auth } from '../../firebase/config'

/** Тестові люди з functions/scripts/seed.mjs — є лише в емуляторі на комп'ютері, не на справжньому сайті */
const PEOPLE = [
  { name: 'Продавець', email: 'seller@example.test', password: 'seller-test-123' },
  { name: 'Покупець', email: 'customer@example.test', password: 'customer-test-123' },
]

/** Вхід однією кнопкою на localhost: тестова база не знає справжніх акаунтів */
export function TestLogin({ run }: { run: (action: () => Promise<unknown>, method: string) => Promise<void> }) {
  return (
    <div className="mb-6 rounded-2xl border-2 border-dashed border-sunset-500 p-4">
      <p className="font-bold">Тестовий сайт на вашому комп'ютері</p>
      <p className="mb-3 text-sm text-sand-700">Справжні акаунти тут не працюють. Натисніть, ким увійти:</p>
      <div className="grid grid-cols-2 gap-2">
        {PEOPLE.map((p) => (
          <button
            key={p.email}
            type="button"
            onClick={() => void run(() => signInWithEmailAndPassword(auth, p.email, p.password), 'test')}
            className="min-h-12 rounded-xl bg-brand-600 px-3 font-bold text-sand-50 hover:bg-brand-700"
          >
            {p.name}
          </button>
        ))}
      </div>
    </div>
  )
}
