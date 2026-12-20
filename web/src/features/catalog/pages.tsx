import { useQuery } from "@tanstack/react-query";
import { KeepHeight } from "../../shared/KeepHeight";
import { BundleOffer } from "../cart/BundleOffer";
import { ListButton } from "./ListButton";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  Info,
  Pencil,
  Store,
  Truck,
  Users,
  X,
} from "lucide-react";
import { createElement, Fragment, useEffect, useRef } from "react";
import { withSourceBreeders } from "../../lib/search";
import { useTranslation } from "react-i18next";
import {
  Link,
  Navigate,
  NavLink,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router";
import { canGoBack, useHere } from "../../shared/navigation";
import { Aloe } from "../../shared/desert";
import { ArticlesSkeleton, CardsSkeleton, CarouselSkeleton, ProductSkeleton } from "../../shared/Skeleton";
import { ICON } from "../../shared/icon";
import { useLang } from "../../i18n";
import { formatPrice, pick } from "../../lib/format";
import { PageTitle, Select } from "../../shared/ui";
import { useBonusBalance } from "../account/api";
import { activeLevels } from "../../lib/promo";
import { usePromo, useShopTexts } from "../cart/promo";
import { SellerOrdersPanel } from "../admin/SellerOrdersPanel";
import { useIsSeller, useWho } from "../auth/authStore";
import { AddToCart } from "../cart/AddToCart";
import { FavoriteButton } from "../favorites/FavoriteButton";
import { forBuyer, useHomePicks, useProduct, useProducts } from "./api";
import { PLANT_CATEGORY } from "../../lib/plants";
import type { Product } from "../../lib/types";
import { KIND_NOTE, kindsOf, useMarkName } from "../../shared/kinds";
import { useCategories } from "./categories";
import { CategoryIcon } from "./CategoryIcon";
import { ParentsLinks } from "./ParentsLinks";
import { PlantFilters, TagBadges } from "./PlantFilters";
import {
  SORTS,
  usePlantFilters,
  type SortOrder,
} from "./usePlantFilters";
import {
  CopyName,
  DeleteButton,
  DisableButton,
  ForSaleButton,
  HomePin,
  KindToggles,
  ProductGrid,
  SellerStock,
  SELLER_ROW,
  VisibilityButton,
} from "./ProductCard";
import { ProductCarousel } from "./ProductCarousel";
import { ProductGallery } from "./ProductGallery";
import { RelatedPlants } from "./RelatedPlants";

// Скільки новинок показати на головній і зі скількох найновіших вибирати (покупцю частину відсіюємо: немає в наявності)

function LoadError() {
  const { t } = useTranslation();
  return <p className="text-red-700">{t("errors.loading")}</p>;
}

/**
 * Кактус на пагорбах — ілюстрація для першого екрана. Вдень (світла тема) — тепле сонце й пташки, що повільно ширяють;
 * вночі (темна) — сонце стає місяцем і з'являються зорі. Небо (градієнт) — фон картки навколо, див. HomePage.
 */
/** Зорі на нічному небі: x, y, радіус. */
const STARS = [
  [28, 22, 1.6],
  [62, 40, 1.1],
  [96, 14, 1.4],
  [128, 52, 1],
  [186, 62, 1.3],
  [40, 70, 0.9],
] as const;

function DesertIllustration() {
  return (
    <svg
      viewBox="0 0 200 140"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="w-72 max-w-full"
    >
      {/* Пальма вдалині (листя гойдається) й алое біля кактуса */}
      <path d="M34 122c2-14 3-26 3-40" strokeWidth="2.5" />
      <g className="origin-[37px_82px] animate-sway" strokeWidth="2.5">
        <path d="M37 82c-6-9-16-9-21 0M37 82c-9-3-16 3-17 12M37 82c6-9 16-9 21 0M37 82c9-3 16 3 17 12M37 82c-1-8-6-13-13-13M37 82c1-8 6-13 13-13" />
      </g>
      <path d="M160 132c-8-4-13-10-15-17M160 132c-4-8-5-15-3-22M160 132c4-8 5-15 3-22M160 132c8-4 13-10 15-17" strokeWidth="2.5" />
      <path d="M100 140V46c0-10 12-10 12 0v94" />
      <path d="M112 82h10c6 0 8-4 8-10V58c0-8 10-8 10 0v16c0 12-8 20-18 20h-10" />
      <path d="M100 96H88c-10 0-16-8-16-18V66c0-8 10-8 10 0v10c0 6 2 9 8 9h10" />
      <path d="M0 132c40-14 70-14 100-4s70 8 100-6" />
      <circle
        cx="160"
        cy="30"
        r="14"
        className="fill-sunset-200 stroke-sunset-500 dark:fill-ink/90 dark:stroke-ink/90"
      />
      {/* Пташки — лише вдень: три «галочки», що повільно пропливають небом */}
      <g className="animate-glide stroke-ink/60 dark:hidden" strokeWidth="1.8">
        <path d="M30 34q4-5 8 0q4-5 8 0" />
        <path d="M52 22q3-4 6 0q3-4 6 0" />
        <path d="M70 40q2.5-3 5 0q2.5-3 5 0" />
      </g>
      {/* Зорі — лише вночі (темна тема): тихо мерехтять, кожна у своєму ритмі; зрідка пролітає падаюча зірка */}
      <g className="hidden fill-ink stroke-none dark:inline">
        {STARS.map(([cx, cy, r], i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={r}
            className="animate-twinkle"
            style={{
              animationDelay: `${i * 0.7}s`,
              animationDuration: `${2.6 + (i % 3) * 0.9}s`,
            }}
          />
        ))}
      </g>
      <path
        d="M44 8l-16 9"
        className="hidden animate-shooting stroke-ink dark:inline"
        strokeWidth="1.5"
      />
    </svg>
  );
}

// Лише показані категорії — і продавцю теж: приховані видно тільки в адмінці «Товари → Категорії» (прохання власниці 16.12.2026)
// people — у каталозі: ще й «Колекції людей», одразу після рослин, щоб на телефоні було видно без гортання (прохання власниці 20.12.2026).
// Категорія одна — її назви на сайті немає, тож поруч із колекціями вона зветься просто «Магазин»
export function CategoryPills({ people = false }: { people?: boolean }) {
  const { t } = useTranslation();
  const { visible: shown, nameOf, single, known } = useCategories();
  if ((single && !people) || !known) return null;
  const pill = ({ isActive }: { isActive: boolean }) =>
    `inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 font-bold whitespace-nowrap max-[374px]:px-3 max-[374px]:text-sm sm:px-5 sm:py-3 ${isActive ? "bg-brand-600 text-sand-50" : "bg-sand-200 hover:bg-sand-300"}`;
  const collections = people && (
    <NavLink to="/collections" className={pill}>
      <Users size={20} strokeWidth={2} className="shrink-0" aria-hidden />
      {t("collection.all")}
    </NavLink>
  );
  return (
    // Телефон: один рядок, що гортається пальцем убік (не три рядки кнопок над товарами); ширше — переноситься
    <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:gap-2.5 sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">
      {shown.map((c, i) => (
        <Fragment key={c}>
          <NavLink to={`/c/${c}`} className={pill}>
            {single ? <Store size={20} strokeWidth={2} className="shrink-0" aria-hidden /> : <CategoryIcon id={c} name={nameOf(c)} />}
            {single ? t("collection.shopTab") : nameOf(c)}
          </NavLink>
          {i === 0 && collections}
        </Fragment>
      ))}
      {!shown.length && collections}
    </nav>
  );
}

/**
 * Банер бонусної програми.
 * Гість бачить «100 грн за реєстрацію + 10%». Залогінений вітальні 100 грн уже отримав (або отримає після
 * підтвердження пошти — про це окрема смужка під шапкою), тож йому лише про 10% і його баланс.
 */
function BonusPromo() {
  const { t } = useTranslation();
  const lang = useLang();
  // Поки вхід перевіряється — як минулого разу, щоб плашка не блимала й не стрибала
  const who = useWho();
  const { balance } = useBonusBalance();
  const { bonusPercent, welcomeBonus } = usePromo();
  const texts = useShopTexts();
  const levels = activeLevels(usePromo());

  // Продавець не купує — бонусна програма йому ні до чого
  if (who === "seller") return null;
  // Бонуси вимкнено в налаштуваннях (0) — і розповідати нічого; вимкнено щось одне — пишемо лише про друге
  const percent = `${bonusPercent}%`;
  const welcome = formatPrice(welcomeBonus, lang);
  if (!bonusPercent && (who === "customer" || !welcomeBonus)) return null;

  // У стилі вітальної плашки (пісок, дюна, помаранчева кнопка), але картка, а замість кактуса — алое
  // (прохання власниці 16.12.2026). Гостю — «100 ₴ +10%» і «Зареєструватися», покупцю — «10%» і «Мої бонуси».
  const promo = who === "customer"
    ? {
        big: <span className="font-display text-5xl font-extrabold text-sunset-600">{percent}</span>,
        title: t("welcome.cashbackTitle", { percent: texts.Percent }),
        text: balance > 0 ? t("welcome.cashbackBalance", { amount: formatPrice(balance, lang) }) : t("welcome.cashbackText"),
        to: "/account",
        cta: t("welcome.toAccount"),
      }
    : {
        big: (
          <span className="flex items-baseline gap-2 font-display font-extrabold">
            {welcomeBonus > 0 && <span className="text-5xl text-sunset-600">{welcomeBonus / 100} ₴</span>}
            {bonusPercent > 0 && (
              <span className={welcomeBonus > 0 ? "text-3xl text-brand-600" : "text-5xl text-sunset-600"}>
                {welcomeBonus > 0 && "+"}
                {percent}
              </span>
            )}
          </span>
        ),
        title: welcomeBonus > 0 ? t("welcome.promoTitle", { welcome }) : t("welcome.cashbackTitle", { percent: texts.Percent }),
        text: !welcomeBonus ? t("welcome.cashbackText") : bonusPercent > 0 ? t("welcome.promoText", { percent: texts.percent }) : t("welcome.promoTextWelcome"),
        to: "/login?mode=signup",
        cta: t("welcome.promoCta"),
      };
  return (
    <section className="relative flex flex-wrap items-center gap-x-8 gap-y-4 overflow-hidden rounded-[32px] bg-sand-200 px-6 pt-6 pb-9 sm:px-8">
      <svg viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden className="absolute inset-x-0 bottom-0 h-5 w-full fill-sand-300">
        <path d="M0 12C30 2 70 4 100 11s70 8 100-3V20H0Z" />
      </svg>
      <div className="relative flex items-end gap-3">
        <Aloe className="h-14 w-14 shrink-0" />
        {promo.big}
      </div>
      <div className="relative min-w-60 flex-1">
        <p className="font-display text-2xl font-extrabold text-brand-700">{promo.title}</p>
        <p className="mt-1 text-sand-700">
          {promo.text}
          {levels.length > 0 && ` ${t("level.promo", { percent: Math.max(...levels.map((l) => l.percent)) })}`}
        </p>
      </div>
      <Link
        to={promo.to}
        className="relative rounded-xl bg-sunset-600 px-6 py-3.5 font-bold text-sand-50 hover:bg-sunset-700"
      >
        {promo.cta}
      </Link>
    </section>
  );
}

/**
 * Статті для головної разом із закріпленими. Вантажаться окремо — щоб тексти блогу не потрапляли в перший файл сайту;
 * сюди приходять уже готовими, тож блок з'являється одразу з картками.
 */
function useHomeArticles() {
  return useQuery({
    queryKey: ["home", "articles"],
    queryFn: async () => {
      const [block] = await Promise.all([
        import("../blog/HomeArticles"),
        import("../blog/pins").then((m) => m.preloadPinned()),
      ]);
      return { Articles: block.default };
    },
  }).data?.Articles;
}

const millis = (t?: { toMillis(): number }) =>
  t?.toMillis() ?? Number.MAX_SAFE_INTEGER;

export function HomePage() {
  const { t } = useTranslation();
  // «Нові надходження» на головній — лише рослини, позначені продавцем шпилькою «на головну», скільки б їх не було,
  // у тому порядку, як їх позначали. Вітрина: і продавець бачить її як покупець (asBuyer) — лише те, що можна купити.
  const isSeller = useIsSeller();
  const picks = useHomePicks();
  const shopTexts = useShopTexts();
  const articles = useHomeArticles();
  const { visible, isVisible } = useCategories();
  const firstCategory = visible[0] ?? "plants";
  const available = (p: Product) => isVisible(p.category) && p.stock > 0;
  // onHome — щоб щойно відкріплена шпилькою рослина одразу зникла з початку списку
  const shown = picks.data
    ?.filter((p) => p.onHome && available(p))
    .sort((a, b) => millis(a.onHomeAt) - millis(b.onHomeAt));
  // Нічого не позначено (чи все позначене закінчилось) — покупцю блок не показуємо, продавцю — підказку

  // Сторінка малюється одразу; кактуси — лише на місці рослин, поки вони вантажаться (прохання власниці 19.12.2026)
  return (
    <div className="space-y-12">
      <SellerOrdersPanel />
      <section className="grid gap-5 md:grid-cols-2">
        <div className="flex min-h-[420px] flex-col justify-between gap-8 rounded-[32px] bg-sunset-600 p-7 min-[360px]:p-8 text-sand-50 sm:p-10">
          <p className="text-[15px] font-bold">{t("home.eyebrow")}</p>
          <h1 className="font-display text-[clamp(2.4rem,12.3vw,3rem)] leading-[0.98] font-extrabold sm:text-6xl">
            {t("home.title")}
          </h1>
          <div className="flex flex-wrap gap-3">
            <Link
              to={`/c/${firstCategory}`}
              className="group inline-flex items-center gap-2 rounded-xl bg-sand-50 px-6 py-3.5 font-bold text-ink transition-transform hover:bg-sand-100 active:scale-[0.97]"
            >
              {t("home.toCatalog")}
              <ArrowRight
                {...ICON}
                className="transition-transform group-hover:translate-x-1"
              />
            </Link>
            <Link
              to="/blog"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3.5 font-bold text-sand-50 transition-transform hover:bg-brand-700 active:scale-[0.97]"
            >
              <BookOpen {...ICON} />
              {t("blog.title")}
            </Link>
          </div>
        </div>
        <div className="grid grid-rows-[1fr_auto] gap-5">
          <div className="flex min-h-[260px] items-end justify-center overflow-hidden rounded-[32px] bg-[linear-gradient(to_bottom,#cfe4e4_0%,#ecdcbc_62%,#e6c590_100%)] text-brand-600 dark:bg-[linear-gradient(to_bottom,#1c1838_0%,#2e2650_55%,#6b3a4a_100%)]">
            <DesertIllustration />
          </div>
          {/* Доставка Новою Поштою й умови під нею.
              У темній темі — графітовий блок із зеленими іконками: яскравим лишається лише банер поруч */}
          <div className="rounded-3xl bg-brand-600 px-6 py-5 text-sand-100 dark:bg-sand-50 dark:text-ink">
            <p className="flex items-center gap-3 font-display text-xl leading-tight font-extrabold">
                <Truck
                  size={26}
                  strokeWidth={2}
                  aria-hidden
                  className="shrink-0 text-sand-300 dark:text-brand-600"
                />
                {t("home.deliveryTitle")}
            </p>
            <p className="mt-3 dark:text-sand-700">{shopTexts.delivery}</p>
          </div>
        </div>
      </section>

      <BonusPromo />

      <CategoryPills />

      {(isSeller || picks.isLoading || picks.isError || !!shown?.length) && (
        <section>
          {/* Один ряд, що гортається; заголовок і стрілки — над ним (ProductCarousel) */}
          {(() => {
            const title = (
              <>
                <h2 className="font-display text-4xl font-extrabold text-brand-600">
                  {t("home.newArrivals")}
                </h2>
                <Link
                  to={`/c/${firstCategory}`}
                  className="group ml-auto inline-flex items-center gap-1.5 font-bold text-brand-600 hover:underline"
                >
                  {t("home.allProductsShort")}
                  <ArrowRight
                    {...ICON}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </Link>
              </>
            );
            return shown?.length ? (
              <ProductCarousel products={shown} asBuyer title={title} />
            ) : (
              <>
                <div className="mb-5 flex min-h-11 flex-wrap items-center gap-4">{title}</div>
                {picks.isLoading && <CarouselSkeleton />}
              </>
            );
          })()}
          {picks.isError && <LoadError />}
          {isSeller && shown?.length === 0 && (
            <p className="rounded-2xl border-2 border-dashed border-sand-300 px-4 py-3 text-sand-700">
              {t("home.noPicks")}
            </p>
          )}
        </section>
      )}

      {/* Блог: три свіжі статті про догляд */}
      <section>
        <div className="mb-5 flex flex-wrap items-baseline gap-4">
          <h2 className="font-display text-4xl font-extrabold text-brand-600">
            {t("blog.homeTitle")}
          </h2>
          <Link
            to="/blog"
            className="group ml-auto inline-flex items-center gap-1.5 font-bold text-brand-600 hover:underline"
          >
            {t("blog.all")}
            <ArrowRight
              {...ICON}
              className="transition-transform group-hover:translate-x-1"
            />
          </Link>
        </div>
        <KeepHeight name="articles" ready={!!articles} first={0}>
          {articles ? createElement(articles) : <ArticlesSkeleton />}
        </KeepHeight>
      </section>
    </div>
  );
}

export function CategoryPage() {
  const { t } = useTranslation();
  const { category } = useParams();
  const { isVisible, nameOf, isLoading: settingsLoading } = useCategories();
  const realSeller = useIsSeller();
  // Продавцю — перемикач «Як бачить покупець» (?view=buyer): сторінка точно така, як у покупця — лише показані рослини,
  // наявність без тих, що не продаються, звичайні картки (лише зі шпилькою «на головну»)
  const [params, setParams] = useSearchParams();
  const buyerView = realSeller && params.get("view") === "buyer";
  const setBuyerView = (on: boolean) => {
    const p = new URLSearchParams(params);
    if (on) p.set("view", "buyer");
    else p.delete("view");
    setParams(p, { replace: true, preventScrollReset: true });
  };
  const products = useProducts(category ?? "", realSeller);
  const filters = usePlantFilters();

  // Фільтри закріплені під шапкою: змінили їх посеред списку — повертаємось на початок нового списку
  const listTop = useRef<HTMLDivElement>(null);
  const { genus, tag, origin, breeder, habitat, sort, inStock } = filters;
  const filterKey = [genus, tag, origin, breeder, habitat, sort, inStock].join("|");
  const lastKey = useRef(filterKey);
  useEffect(() => {
    if (lastKey.current === filterKey) return;
    lastKey.current = filterKey;
    const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 0;
    const top = listTop.current?.getBoundingClientRect().top;
    if (top !== undefined && top < header) window.scrollTo({ top: window.scrollY + top - header });
  }, [filterKey]);

  if (!category || (!settingsLoading && !isVisible(category)))
    return <Navigate to="/" replace />;

  // «Як бачить покупець»: з даних продавця робимо покупцеву версію — те саме, що завантажив би покупець
  // Форми знаходяться й за селекціонером звичайної версії (sourceBreeder)
  const raw = buyerView
    ? products.data?.filter((p) => p.isActive).map(forBuyer)
    : products.data;
  const list = raw ? withSourceBreeders(raw) : raw;
  const shown = list ? filters.apply(list) : undefined;
  const summary = shown && (
    <>
      <p className="font-bold">
        {t(
          category === PLANT_CATEGORY
            ? "catalog.found"
            : "catalog.foundProducts",
          { count: shown.length },
        )}
      </p>
      {filters.active && (
        <button
          onClick={filters.reset}
          className="min-h-10 rounded-xl px-3 font-bold text-brand-600 underline hover:bg-sand-200"
        >
          {t("catalog.resetFilters")}
        </button>
      )}
    </>
  );

  return (
    <div className="space-y-6">
      {/* Назва категорії вже на вибраній плашці категорій — заголовок лише для читалок екрана */}
      <h1 className="sr-only">{nameOf(category)}</h1>
      {buyerView && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-lavender-400 bg-lavender-50 px-4 py-3">
          <Eye
            size={20}
            strokeWidth={2.25}
            className="shrink-0 text-lavender-700"
            aria-hidden
          />
          <p className="min-w-0 flex-1 text-sm font-bold text-ink">
            {t("catalog.buyerViewOn")}
          </p>
          <button
            type="button"
            onClick={() => setBuyerView(false)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-lavender-700 px-3 text-sm font-bold text-sand-50 hover:bg-ink"
          >
            <X size={16} strokeWidth={2.5} aria-hidden />
            {t("catalog.buyerViewOff")}
          </button>
        </div>
      )}
      <CategoryPills people />
      {products.data?.length === 0 && (
        <p className="text-sand-700">{t("catalog.empty")}</p>
      )}
      {/* Фільтри й сортування — одразу, ще поки рослини вантажаться */}
      {(products.isLoading || !!list?.length) && (
        <>
          <div ref={listTop} className="mb-0" aria-hidden />
          {/* Телефон: кількість — над закріпленим блоком, щоб він займав менше екрана */}
          <div className="mb-1 flex min-h-10 flex-wrap items-center gap-3 sm:hidden">
            {summary}
          </div>
          {/* Фільтри й сортування закріплені під шапкою при прокручуванні (прохання власниці 19.12.2026) */}
          <div className="sticky top-[var(--header-h,0px)] z-[25] -mx-4 space-y-2 bg-sand-100 px-4 py-2 sm:space-y-3 sm:py-3">
            <PlantFilters
              products={list ?? []}
              loading={!list}
              filters={filters}
              category={category}
              end={
                // Продавцю — в одному ряду з фільтрами (прохання власниці 19.12.2026); на вузькому екрані — лише око
                realSeller && !buyerView ? (
                  <button
                    type="button"
                    onClick={() => setBuyerView(true)}
                    aria-label={t("catalog.buyerView")}
                    title={t("catalog.buyerView")}
                    className="inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center gap-1.5 rounded-full border-2 border-sand-300 bg-sand-50 text-sm font-bold whitespace-nowrap text-ink transition-colors hover:border-brand-600 lg:px-3.5"
                  >
                    <Eye size={16} strokeWidth={2.25} aria-hidden />
                    <span className="hidden lg:inline">{t("catalog.buyerView")}</span>
                  </button>
                ) : undefined
              }
            />
            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-1 whitespace-nowrap sm:flex">{summary}</div>
              {/* «Лише в наявності» — сховати рослини, яких зараз немає (за замовчуванням вони просто йдуть у кінці) */}
              <label className="mr-auto -ml-2 inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl px-2 text-sm font-bold whitespace-nowrap text-sand-700 hover:bg-sand-200 sm:mr-0 sm:ml-auto">
                <input
                  type="checkbox"
                  checked={filters.inStock}
                  onChange={(e) => filters.setInStock(e.target.checked)}
                  className="h-5 w-5 accent-brand-600"
                />
                {t("catalog.inStockOnly")}
              </label>
              <label className="flex min-w-0 items-center gap-2 text-sm font-bold text-sand-700">
                {/* На телефоні й планшеті без підпису — щоб усе вмістилося в один рядок */}
                <span className="sr-only lg:not-sr-only">{t("catalog.sort")}</span>
                <Select
                  compact
                  className="max-w-full min-w-0"
                  value={filters.sort}
                  onChange={(e) => filters.setSort(e.target.value as SortOrder)}
                >
                  {SORTS.map(
                    (s) => (
                      <option key={s} value={s}>
                        {t(`catalog.sorts.${s}`)}
                      </option>
                    ),
                  )}
                </Select>
              </label>
            </div>
          </div>
        </>
      )}
      {products.isLoading && <CardsSkeleton seller={realSeller && !buyerView} />}
      {products.isError && <LoadError />}
      {shown && shown.length === 0 && products.data!.length > 0 && (
        <p className="text-sand-700">{t("catalog.noMatches")}</p>
      )}
      {shown && (
        <ProductGrid
          products={shown}
          asBuyer={buyerView}
        />
      )}
    </div>
  );
}

const BACK =
  "group inline-flex min-h-11 items-center gap-1.5 font-bold text-brand-600 hover:underline";

export function ProductPage() {
  const { t } = useTranslation();
  const markName = useMarkName();
  const lang = useLang();
  const { slug = "" } = useParams();
  const isSeller = useIsSeller();
  // Продавець відкриває й приховані товари (напр. з пошуку) — покупцям вони «не знайдено».
  const { data: product, isLoading, isError } = useProduct(slug, isSeller);
  const { isVisible, nameOf, single } = useCategories();
  const navigate = useNavigate();
  const here = useHere();

  if (isLoading || isError)
    return (
      <div>
        <Link to="/c/plants" className={BACK}>
          <ArrowLeft {...ICON} />
          {t("product.backShort")}
        </Link>
        {isError ? <LoadError /> : <ProductSkeleton seller={isSeller} />}
      </div>
    );
  // Відкрили за старою адресою (її змінили) — переходимо на нову
  if (product && product.slug !== slug)
    return <Navigate to={`/product/${product.slug}`} replace />;
  // Товар прибрали чи приховали (напр. посилання збережене раніше) — пропонуємо, куди піти далі.
  if (!product || (!isSeller && !isVisible(product.category))) {
    return (
      <div className="py-8 text-center">
        <PageTitle>{t("product.notFound")}</PageTitle>
        <p className="-mt-2 text-sand-700">{t("product.notFoundHint")}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/c/plants"
            className="rounded-xl bg-brand-600 px-6 py-3.5 font-bold text-sand-50 hover:bg-brand-700"
          >
            {t("home.toCatalog")}
          </Link>
          <Link
            to="/search"
            className="rounded-xl bg-sand-200 px-6 py-3.5 font-bold hover:bg-sand-300"
          >
            {t("search.title")}
          </Link>
        </div>
      </div>
    );
  }

  const name = pick(product.name, lang);

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        {/* Прийшли з пошуку, каталогу з фільтрами тощо — «Назад» повертає саме туди (з тим самим запитом).
            Відкрили сторінку напряму — ведемо в каталог її категорії. */}
        {canGoBack() ? (
          <button type="button" onClick={() => navigate(-1)} className={BACK}>
            <ArrowLeft
              {...ICON}
              className="transition-transform group-hover:-translate-x-1"
            />
            {t("admin.back")}
          </button>
        ) : (
          <Link to={`/c/${product.category}`} className={BACK}>
            <ArrowLeft
              {...ICON}
              className="transition-transform group-hover:-translate-x-1"
            />
            {t("product.backShort")}
          </Link>
        )}
        {/* Продавець бачить товар як покупець, але може одразу перейти до редагування */}
        {isSeller && (
          <Link
            to={`/admin/products/${product.id}`}
            state={{ from: here }}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-600 px-4 font-bold text-sand-50 transition-transform hover:bg-brand-700 active:scale-[0.97]"
          >
            <Pencil {...ICON} />
            {t("admin.edit")}
          </Link>
        )}
      </div>
      {!product.isActive && (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-sand-200 px-4 py-3 font-bold text-sand-800">
          <EyeOff {...ICON} />
          {t(product.disabled ? "product.disabledNotice" : "product.hiddenNotice")}
        </p>
      )}
      <div className="mt-5 grid gap-8 md:grid-cols-2">
        <ProductGallery images={product.images} alt={name} cuttingPhoto={product.cuttingPhoto} babyPhoto={product.babyPhoto} />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {!single && (
              <span className="inline-block rounded-full bg-sand-200 px-4 py-1.5 text-sm font-bold">
                {nameOf(product.category)}
              </span>
            )}
            {product.genus && (
              <Link
                to={`/c/${product.category}?genus=${encodeURIComponent(product.genus)}`}
                className="rounded-full border-2 border-sand-200 px-4 py-1 text-sm font-bold italic hover:border-brand-500"
              >
                {product.genus}
              </Link>
            )}
          </div>
          <h1 className="mt-4 font-display text-4xl leading-tight font-extrabold text-brand-600 sm:text-5xl">
            {markName(name, product.tags)}
          </h1>
          {/* Продавцю — ті самі швидкі кнопки, що й на картці: кількість, потім кнопки в тому самому порядку, що й скрізь */}
          {isSeller && (
            <div className="mt-2 max-w-md">
              {/* Кількість — окремим рядком, під нею всі кнопки одним рівним рядом (як на картці) */}
              <SellerStock product={product} />
              <div className={`mt-2.5 ${SELLER_ROW}`}>
              {/* Скопіювати назву — першою серед кнопок-іконок */}
              <CopyName name={name} boxed />
              <VisibilityButton product={product} name={name} compact />
              <ForSaleButton product={product} name={name} compact />
              <HomePin product={product} name={name} compact />
              <ListButton product={product} name={name} />
              {product.category === PLANT_CATEGORY && (
                <KindToggles product={product} name={name} />
              )}
              <DisableButton product={product} name={name} />
              <Link
                to={`/admin/products/${product.id}`}
                state={{ from: here }}
                aria-label={t("admin.editNamed", { name })}
                title={t("admin.edit")}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-sand-50 transition-colors hover:bg-brand-700"
              >
                <Pencil size={18} strokeWidth={2.25} aria-hidden />
              </Link>
              <DeleteButton
                product={product}
                name={name}
                compact
                onDeleted={() =>
                  canGoBack()
                    ? navigate(-1)
                    : navigate(`/c/${product.category}`, { replace: true })
                }
              />
              </div>
            </div>
          )}
          <TagBadges tags={product.tags} className="mt-3" />
          {/* Спершу те, що потрібно для покупки (ціна, наявність, кошик) — на телефоні це видно одразу під фото;
              інші назви й походження — нижче, разом з описом */}
          <p className="mt-3 font-display text-3xl font-extrabold text-sunset-600">
            {formatPrice(product.price, lang)}
          </p>
          <p className="mt-1 text-sm text-sand-700">
            {product.stock > 0
              ? t("product.inStock", { count: product.stock })
              : t("product.outOfStock")}
          </p>
          {/* Живець чи дітка: покупець має знати, що отримає одну маленьку рослинку, а не те, що може здатися з фото */}
          {kindsOf(product.tags).map((kind) => (
            <p key={kind} className={`mt-4 flex gap-2.5 rounded-2xl border-2 p-4 text-sm leading-relaxed ${KIND_NOTE[kind].box}`}>
              <Info
                size={18}
                strokeWidth={2.25}
                className={`mt-0.5 shrink-0 ${KIND_NOTE[kind].icon}`}
                aria-hidden
              />
              <span>
                <strong>{t(`product.${kind}Title`)}</strong>{" "}
                {t(`product.${kind}Note`)}
              </span>
            </p>
          ))}
          {/* Кошик — для покупця (продавець редагує товар кнопкою вгорі); улюблене — для всіх, продавцю ще й з кількістю лайків */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {!isSeller && <AddToCart product={product} size="lg" />}
            <FavoriteButton product={product} variant="lg" />
          </div>
          {!isSeller && <BundleOffer product={product} />}
          {product.aliases && product.aliases.length > 0 && (
            <p className="mt-6 text-sand-700">
              <span className="font-bold">{t("search.aliases")}:</span>{" "}
              {product.aliases.join(", ")}
            </p>
          )}
          <ParentsLinks
            parents={product.parents}
            origin={product.origin}
            habitat={product.habitat}
            breeder={product.breeder}
            base={
              product.origin === "cultivar" ||
              product.tags?.includes("hybridName")
                ? (product.base ?? null)
                : undefined
            }
            label
            className="mt-4"
          />
          <p className="mt-8 leading-relaxed whitespace-pre-line">
            {pick(product.description, lang)}
          </p>
          {product.specs && product.specs.length > 0 && (
            <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border-2 border-sand-200 bg-sand-200 text-sm">
              {product.specs.map((spec, i) => (
                <div key={i} className="contents">
                  <dt className="bg-sand-50 px-4 py-3 text-sand-700">
                    {pick(spec.label, lang)}
                  </dt>
                  <dd className="bg-sand-50 px-4 py-3 font-medium">
                    {pick(spec.value, lang)}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
      {/* Батьки, «діти», інші форми й рослини зі спільним батьком — ті, що є в наявності */}
      <RelatedPlants product={product} />
    </div>
  );
}
