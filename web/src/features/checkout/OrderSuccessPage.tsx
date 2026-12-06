import { useTranslation } from "react-i18next";
import { Send } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Link, useLocation, useParams } from "react-router";
import { useLang } from "../../i18n";
import { formatPrice } from "../../lib/format";
import { SucculentIcon } from "../../shared/ui";
import { CareGuide } from "../account/CareGuide";

export function OrderSuccessPage() {
  const { t } = useTranslation();
  const lang = useLang();
  const { number } = useParams();
  // Передається з CheckoutPage; після перезавантаження сторінки його вже немає — тоді просто не показуємо.
  const state = useLocation().state as SuccessState | null;
  const bonusEarned = state?.bonusEarned ?? 0;
  const telegram = useTelegram(number, state);

  return (
    <div className="space-y-8">
      <div className="mx-auto max-w-xl rounded-[32px] bg-sand-50 px-6 py-12 text-center">
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-brand-100 text-brand-600">
          <SucculentIcon className="w-14" />
        </div>
        <h1 className="mt-6 font-display text-4xl font-extrabold text-brand-600">
          {t("success.title")}
        </h1>
        <p className="mt-4 inline-block rounded-full bg-sand-200 px-5 py-2 text-lg font-bold">
          {t("success.number", { number })}
        </p>
        <p className="mt-4 text-sand-700">{t("success.text")}</p>
        {bonusEarned > 0 && (
          <p className="mt-4 font-medium text-brand-600">
            {t("bonus.willEarn", { amount: formatPrice(bonusEarned, lang) })}
          </p>
        )}
        {telegram?.linked && (
          <p className="mt-6 flex items-center justify-center gap-2 rounded-2xl bg-brand-100 px-4 py-3 text-sm font-medium text-brand-700">
            <Send className="h-4 w-4 shrink-0" aria-hidden />
            {t("success.telegramLinked")}
          </p>
        )}
        {telegram && !telegram.linked && (
          <div className="mt-6 rounded-2xl border-2 border-brand-100 bg-brand-50 px-5 py-5">
            <p className="font-display text-lg font-bold">{t("success.telegramTitle")}</p>
            <p className="mt-1 text-sm text-sand-700">{t("success.telegramText")}</p>
            <a
              href={`https://t.me/${TELEGRAM_BOT}?start=${telegram.key}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3.5 font-bold text-sand-50 hover:bg-brand-700"
            >
              <Send className="h-5 w-5" aria-hidden />
              {t("success.telegramButton")}
            </a>
            {/* Те саме посилання QR-кодом — зручно, коли замовляли з комп’ютера, а Telegram на телефоні */}
            <div className="mt-5 flex flex-col items-center gap-2">
              <QRCodeSVG
                value={`https://t.me/${TELEGRAM_BOT}?start=${telegram.key}`}
                size={160}
                marginSize={2}
                bgColor="#ffffff"
                fgColor="#1f2a1f"
                className="rounded-xl"
                role="img"
                aria-label={t("success.telegramQr")}
              />
              <p className="text-xs text-sand-700">{t("success.telegramQr")}</p>
            </div>
          </div>
        )}
        <Link
          to="/"
          className={telegram && !telegram.linked
            ? "mt-6 inline-block font-bold text-brand-600 underline-offset-4 hover:underline"
            : "mt-8 inline-block rounded-xl bg-brand-600 px-6 py-3.5 font-bold text-sand-50 hover:bg-brand-700"}
        >
          {t("success.continue")}
        </Link>
      </div>
      {/* Поки рослина їде — коротка пам’ятка, що з нею робити (з посиланнями на статті) */}
      <CareGuide />
    </div>
  );
}

/** Бот магазину в Telegram (functions/src/telegram.ts, BOT_USERNAME) */
const TELEGRAM_BOT = "succulent_vibes_bot";

interface SuccessState {
  bonusEarned?: number;
  telegramKey?: string;
  telegramLinked?: boolean;
}

/**
 * Посилання «Стежити за замовленням у Telegram»: ключ приходить з CheckoutPage і запам’ятовується
 * в sessionStorage — щоб кнопка не зникла після перезавантаження сторінки.
 */
function useTelegram(number: string | undefined, state: SuccessState | null) {
  const storageKey = `succulents.tg.${number}`;
  if (state?.telegramKey) {
    const value = { key: state.telegramKey, linked: !!state.telegramLinked };
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      /* приватний режим — не страшно */
    }
    return value;
  }
  try {
    const saved = sessionStorage.getItem(storageKey);
    return saved ? (JSON.parse(saved) as { key: string; linked: boolean }) : null;
  } catch {
    return null;
  }
}
