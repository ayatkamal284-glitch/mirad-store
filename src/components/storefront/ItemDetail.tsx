"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import type { MiradItem, MiradReview, MiradVariant } from "@/lib/catalog/mirad"
import { formatEGP, getDiscountPercent, getItemImages, getItemStock } from "@/lib/catalog/mirad"
import { useRouter } from "next/navigation"
import { useEffectiveCatalog } from "@/lib/catalog/store"
import { BRANDS } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"
import { useStoreReviews } from "@/lib/reviews/store"
import { submitStockNotification } from "@/lib/catalog/forms"
import { addToCart, createCartItem } from "@/lib/cart/cart"
import { Stars, RatingSummary } from "./Stars"
import { ReviewForm } from "./ReviewForm"
import { RoutineAndPrepCard } from "./RoutineAndPrepCard"
import { safeImageUrl } from "@/lib/security/urls"
import { WishlistButton } from "./WishlistButton"
import { getItemSuitabilityTags, isBeginnerFriendly } from "@/lib/catalog/badges"

const SECTION_LABELS: Record<string, string> = {
  hair: "العناية بالشعر",
  skin: "العناية بالبشرة",
  body: "العناية بالجسم",
  package: "باكدج",
  "herbal-blends": "المشروبات العشبية",
  "single-herbs": "الأعشاب المفردة",
  "care-snacks": "العناية والسناكس",
  "online-programs": "البرامج الأونلاين",
}

export function ItemDetail({
  item: initialItem,
  reviews,
  backHref,
  backLabel,
}: {
  item: MiradItem
  reviews: MiradReview[]
  backHref: string
  backLabel: string
}) {
  const { items: effectiveItems, ready: catalogReady } = useEffectiveCatalog()
  const { brand } = useActiveBrand()
  const brandName = BRANDS[brand ?? "mirad"].nameAr
  const effectiveItem = effectiveItems.find((entry) => entry.id === initialItem.id)
  const item = effectiveItem ?? initialItem
  const shareOnWhatsApp = () => {
    if (typeof window === "undefined") return
    const url = window.location.href
    const text = `شوفت ${item.name} من ${brandName} وحبيت أشاركه معاكِ:\n${url}`
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer")
  }

  const { reviews: allReviews, ready: reviewsReady } = useStoreReviews()
  const liveReviews = useMemo(
    () =>
      allReviews
        .filter((review) => review.itemId === item.id && review.status === "approved")
        .map((review, index) => ({
          id: index + 1,
          itemId: review.itemId,
          name: review.name,
          rating: review.rating,
          comment: review.comment,
          date: review.date,
          isFeatured: review.isFeatured,
        })),
    [allReviews, item.id],
  )
  const displayReviews = reviewsReady ? liveReviews : reviews

  const [selectedId, setSelectedId] = useState(item.variants[0]?.id ?? "")
  const selected: MiradVariant = useMemo(() => {
    return item.variants.find((variant) => variant.id === selectedId) ?? item.variants[0]
  }, [item.variants, selectedId])

  const discount = getDiscountPercent(selected.price, selected.compare_at_price)
  const itemOutOfStock = item.availability === "out_of_stock" || getItemStock(item) <= 0
  const variantOutOfStock = !selected || selected.stock_quantity <= 0
  const outOfStock = itemOutOfStock || variantOutOfStock

  const [added, setAdded] = useState(false)
  const images = getItemImages(item).map(safeImageUrl).filter(Boolean)
  const [imageIndex, setImageIndex] = useState(0)

  useEffect(() => {
    setImageIndex(0)
  }, [item.id])

  const activeImage = images[Math.min(imageIndex, Math.max(0, images.length - 1))] ?? BRANDS[brand ?? "mirad"].logoUrl
  const [notifyName, setNotifyName] = useState("")
  const [notifyPhone, setNotifyPhone] = useState("")
  const [notifyEmail, setNotifyEmail] = useState("")
  const [notifyStatus, setNotifyStatus] = useState<"idle" | "sending" | "done">("idle")
  const router = useRouter()
  const isProgram = item.section === "online-programs"

  const handleAddToCart = () => {
    if (!selected || outOfStock) return
    addToCart(createCartItem(item, selected, 1))
    if (isProgram) {
      router.push("/checkout/")
      return
    }
    setAdded(true)
    window.setTimeout(() => setAdded(false), 2500)
  }

  const handleNotify = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selected || !notifyName.trim() || !notifyPhone.trim()) return
    setNotifyStatus("sending")
    await submitStockNotification({
      itemId: item.id,
      itemName: item.name,
      variantSku: selected.sku,
      variantLabel: selected.label,
      name: notifyName.trim(),
      email: notifyEmail.trim(),
      phone: notifyPhone.trim(),
    })
    setNotifyStatus("done")
    setNotifyName("")
    setNotifyPhone("")
    setNotifyEmail("")
  }

  if (catalogReady && (!effectiveItem || item.availability === "hidden")) {
    return (
      <main className="arabic pb-16">
        <div className="mx-auto max-w-2xl px-4 pt-16">
          <div className="rounded-brand border border-black/5 bg-white p-8 text-center shadow-sm">
            <h1 className="text-2xl font-bold text-primary-950">هذا الصنف غير متاح حالياً</h1>
            <p className="mt-2 text-sm leading-7 text-gray-600">
              ربما تم إخفاؤه أو حذفه من إدارة المتجر. يمكنك تصفّح باقي منتجات وباكدجات {brandName}.
            </p>
            <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
              <Link href="/products/" className="btn-primary">
                تصفّحي المنتجات
              </Link>
              <Link
                href="/packages/"
                className="rounded-brand border border-primary-200 px-4 py-2 text-sm font-bold text-primary-800 hover:bg-primary-50"
              >
                تصفّحي الباكدجات
              </Link>
            </div>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="arabic pb-16">
      <div className="mx-auto max-w-7xl px-4 pt-8">
        {/* مسار التنقل */}
        <nav className="mb-6 flex flex-wrap items-center gap-2 text-sm text-gray-500" aria-label="مسار التنقل">
          <Link href="/" className="hover:text-primary-700">الرئيسية</Link>
          <span aria-hidden="true">/</span>
          <Link href={backHref} className="hover:text-primary-700">{backLabel}</Link>
          <span aria-hidden="true">/</span>
          <span className="text-primary-900">{item.name}</span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-2">
          {/* الصورة */}
          <div className="relative overflow-hidden rounded-brand border border-black/5 bg-white shadow-sm">
            <div className="relative">
              <img
                src={activeImage}
                alt={`${item.name} — ${brandName}`}
                className="h-full max-h-[520px] w-full object-cover"
              />
              {images.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setImageIndex((current) => (current - 1 + images.length) % images.length)
                    }
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/85 px-2.5 py-1 text-xl font-bold text-primary-950 shadow hover:bg-white"
                    aria-label="الصورة السابقة"
                  >
                    ›
                  </button>
                  <button
                    type="button"
                    onClick={() => setImageIndex((current) => (current + 1) % images.length)}
                    className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/85 px-2.5 py-1 text-xl font-bold text-primary-950 shadow hover:bg-white"
                    aria-label="الصورة التالية"
                  >
                    ‹
                  </button>
                  <span className="numeric absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-primary-950/80 px-2 py-0.5 text-[11px] font-bold text-white">
                    {Math.min(imageIndex, images.length - 1) + 1} / {images.length}
                  </span>
                </>
              ) : null}
            </div>
            <span className="absolute right-4 top-4 rounded-full bg-primary-900/90 px-3 py-1 text-xs font-bold text-white">
              {item.section === "package"
                ? `باكدج ${brandName}`
                : SECTION_LABELS[item.section] ?? ""}
            </span>
            {discount !== null && (
              <span className="absolute left-4 top-4 rounded-full bg-accent-500 px-3 py-1 text-xs font-bold text-primary-950">
                خصم {discount}%
              </span>
            )}
            {images.length > 1 ? (
              <div className="grid grid-cols-5 gap-2 border-t border-gray-100 p-3">
                {images.map((image, thumbIndex) => (
                  <button
                    key={`${image}-${thumbIndex}`}
                    type="button"
                    onClick={() => setImageIndex(thumbIndex)}
                    className={`overflow-hidden rounded border ${
                      thumbIndex === Math.min(imageIndex, images.length - 1)
                        ? "border-primary-600 ring-1 ring-primary-400"
                        : "border-gray-200 hover:border-primary-300"
                    }`}
                    aria-label={`عرض الصورة ${thumbIndex + 1}`}
                  >
                    <img src={image} alt="" className="h-14 w-full object-cover" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* المعلومات */}
          <div>
            <h1 className="text-3xl font-bold text-primary-950 sm:text-4xl">{item.name}</h1>
            <p className="mt-2 text-lg text-primary-700">{item.tagline}</p>

            {displayReviews.length > 0 ? (
              <div className="mt-4 max-w-sm">
                <RatingSummary reviews={displayReviews} />
              </div>
            ) : (
              <p className="mt-4 text-sm text-gray-500">لا توجد تقييمات منشورة بعد — كوني أول من تشارك تجربتها.</p>
            )}

            {/* السعر الديناميكي */}
            <div className="mt-5 rounded-brand border border-accent-200 bg-accent-50 p-4">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="text-3xl font-bold text-primary-900">{formatEGP(selected.price)}</span>
                {selected.compare_at_price && selected.compare_at_price > selected.price && (
                  <span className="text-lg text-gray-400 line-through">
                    {formatEGP(selected.compare_at_price)}
                  </span>
                )}
                <span className="text-sm text-gray-600">
                  {outOfStock
                    ? "غير متوفر حالياً"
                    : item.type === "package" && !item.free_shipping
                      ? "السعر + الشحن يُحسب عند الطلب"
                      : item.free_shipping
                        ? "السعر شامل الشحن"
                        : "السعر يشمل اختيارك"}
                </span>
              </div>
            </div>

            {/* اختيار الوزن/الحجم */}
            {item.variants.length > 1 && (
              <div className="mt-5">
                <p className="mb-2 text-sm font-bold text-primary-900">اختاري الوزن / الحجم</p>
                <div className="flex flex-wrap gap-2">
                  {item.variants.map((variant) => {
                    const active = variant.id === selected.id
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setSelectedId(variant.id)}
                        className={`rounded-brand border px-4 py-2 text-sm font-bold transition-colors ${
                          active
                            ? "border-primary-700 bg-primary-700 text-white"
                            : "border-black/10 bg-white text-primary-900 hover:border-primary-500"
                        }`}
                        aria-pressed={active}
                      >
                        {variant.label} — {formatEGP(variant.price)}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* حالة التوفر */}
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {outOfStock ? (
                <span className="rounded-full bg-red-50 px-4 py-1.5 text-sm font-bold text-red-700">نفذت الكمية</span>
              ) : (
                <span className="rounded-full bg-primary-100 px-4 py-1.5 text-sm font-bold text-primary-800">متوفر</span>
              )}
              {!isProgram && item.free_shipping && (
                <span className="rounded-full bg-accent-100 px-4 py-1.5 text-sm font-bold text-accent-800">
                  شحن مجاني
                </span>
              )}
              {!isProgram && selected && !variantOutOfStock && (
                <span className="text-xs text-gray-500">المتوفر: {selected.stock_quantity} عبوة</span>
              )}
            </div>

            {/* أزرار الإجراء */}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              {outOfStock ? (
                <a
                  href="#notify"
                  className="flex-1 rounded-brand bg-primary-800 px-4 py-3 text-center text-sm font-bold text-white transition-colors hover:bg-primary-700"
                >
                  أعلمني عند التوفر
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="flex-1 rounded-brand bg-primary-800 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-primary-700"
                >
                  {isProgram ? "احجزي دلوقتي" : "أضيفي إلى السلة"}
                </button>
              )}
              <Link
                href={backHref}
                className="rounded-brand border border-primary-700 px-4 py-3 text-center text-sm font-bold text-primary-800 transition-colors hover:bg-primary-50"
              >
                {backLabel}
              </Link>
            </div>

            {added && (
              <p className="mt-3 rounded-brand bg-primary-50 px-4 py-2 text-sm font-bold text-primary-800" role="status">
                تمت إضافة {item.name} ({selected.label}) إلى السلة.
              </p>
            )}
          </div>
        </div>

        {/* الوصف والفوائد */}
        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          <section className="rounded-brand border border-black/5 bg-white p-6 shadow-sm lg:col-span-2">
            <h2 className="text-xl font-bold text-primary-950">الوصف</h2>
            <p className="mt-3 leading-8 text-gray-700">{item.description}</p>

            {item.suitable_for && (
              <>
                <h3 className="mt-6 text-base font-bold text-primary-900">مناسب لـ</h3>
                <p className="mt-2 leading-7 text-gray-700">{item.suitable_for}</p>
              </>
            )}

            {item.ingredients.length > 0 && (
              <>
                <h3 className="mt-6 text-base font-bold text-primary-900">المكونات</h3>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {item.ingredients.map((ingredient) => (
                    <li key={ingredient} className="rounded-full bg-primary-50 px-3 py-1 text-sm text-primary-800">
                      {ingredient}
                    </li>
                  ))}
                </ul>
              </>
            )}

            {item.benefits.length > 0 && (
              <>
                <h3 className="mt-6 text-base font-bold text-primary-900">الفوائد</h3>
                <ul className="mt-2 space-y-2">
                  {item.benefits.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-2 text-gray-700">
                      <span className="mt-1 text-accent-600" aria-hidden="true">✓</span>
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <aside className="space-y-6">
            <section className="rounded-brand border border-accent-200 bg-accent-50 p-6 shadow-sm">
              <h2 className="text-lg font-bold text-primary-950">طريقة الاستخدام</h2>
              <ol className="mt-3 space-y-3 text-sm leading-7 text-gray-700">
                {item.usage.map((step, index) => (
                  <li key={step} className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-800 text-xs font-bold text-white">
                      {index + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </section>

            {item.usage_card.length > 0 && (
              <section className="rounded-brand border border-black/5 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-bold text-primary-950">كارت الاستخدام</h2>
                <ul className="mt-3 space-y-2 text-sm leading-7 text-gray-700">
                  {item.usage_card.map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <span className="mt-1 text-primary-600" aria-hidden="true">•</span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {item.features.length > 0 && (
              <section className="rounded-brand border border-black/5 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-bold text-primary-950">المميزات</h2>
                <ul className="mt-3 space-y-2 text-sm leading-7 text-gray-700">
                  {item.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <span className="mt-1 text-accent-600" aria-hidden="true">★</span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        </div>

        {/* تفاصيل الباكدج */}
        {item.type === "package" && (
          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            <section className="rounded-brand border border-black/5 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-primary-950">محتويات الباكدج</h2>
              <ul className="mt-3 space-y-2 text-sm leading-7 text-gray-700">
                {item.package_contents.map((content) => (
                  <li key={content} className="flex items-start gap-2">
                    <span className="mt-1 text-accent-600" aria-hidden="true">✓</span>
                    <span>{content}</span>
                  </li>
                ))}
              </ul>
            </section>

            {item.follow_up_card.length > 0 && (
              <section className="rounded-brand border border-black/5 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-bold text-primary-950">كارت المتابعة والنصائح</h2>
                <ul className="mt-3 space-y-2 text-sm leading-7 text-gray-700">
                  {item.follow_up_card.map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <span className="mt-1 text-primary-600" aria-hidden="true">•</span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {(item.discount_card || item.gift) && (
              <section className="rounded-brand border border-accent-300 bg-accent-50 p-6 shadow-sm">
                <h2 className="text-lg font-bold text-primary-950">مزايا إضافية</h2>
                {item.discount_card && (
                  <p className="mt-3 rounded-brand bg-white px-4 py-3 text-sm font-bold text-accent-800">
                    {item.discount_card}
                  </p>
                )}
                {item.gift && (
                  <p className="mt-3 rounded-brand bg-white px-4 py-3 text-sm font-bold text-primary-800">
                    هدية: {item.gift}
                  </p>
                )}
              </section>
            )}
          </div>
        )}

        {/* نموذج أعلمني عند التوفر */}
        {outOfStock && (
          <section id="notify" className="mt-12 scroll-mt-32 rounded-brand border border-accent-300 bg-accent-50 p-6 sm:p-8">
            <h2 className="text-2xl font-bold text-primary-950">أعلمني عند التوفر</h2>
            <p className="mt-2 text-sm leading-7 text-gray-700">
              اتركي بياناتك وسنُعلمك فور توفر «{item.name}» — {selected.label}. بياناتك محفوظة لهذا الغرض فقط.
            </p>

            {notifyStatus === "done" ? (
              <div className="mt-4 rounded-brand bg-white p-4 text-sm font-bold text-primary-800" role="status">
                تم تسجيل طلبك بنجاح، سنتواصل معك عند توفر المنتج. شكراً لاهتمامك بـ{brandName}.
              </div>
            ) : (
              <form onSubmit={handleNotify} className="mt-4 grid gap-4 sm:grid-cols-3">
                <label className="block text-sm">
                  <span className="mb-1 block font-bold text-primary-900">الاسم</span>
                  <input
                    type="text"
                    required
                    value={notifyName}
                    onChange={(event) => setNotifyName(event.target.value)}
                    className="input-field"
                    placeholder="اسمك"
                  />
                </label>
                <label className="block text-sm">
                  <span className="mb-1 block font-bold text-primary-900">رقم الهاتف / واتساب</span>
                  <input
                    type="tel"
                    required
                    value={notifyPhone}
                    onChange={(event) => setNotifyPhone(event.target.value)}
                    className="input-field numeric"
                    placeholder="+20 1X XXX XXXX"
                    dir="ltr"
                  />
                </label>
                <label className="block text-sm">
                  <span className="mb-1 block font-bold text-primary-900">البريد الإلكتروني (اختياري)</span>
                  <input
                    type="email"
                    value={notifyEmail}
                    onChange={(event) => setNotifyEmail(event.target.value)}
                    className="input-field numeric"
                    placeholder="name@example.com"
                    dir="ltr"
                  />
                </label>
                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    disabled={notifyStatus === "sending"}
                    className="rounded-brand bg-primary-800 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-primary-700 disabled:opacity-60"
                  >
                    {notifyStatus === "sending" ? "جارٍ التسجيل…" : "سجّلي طلبي"}
                  </button>
                </div>
              </form>
            )}
          </section>
        )}

        {/* التقييمات */}
        <section id="reviews" className="mt-12 scroll-mt-32">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-primary-950">تقييمات وآراء العميلات</h2>
              <p className="mt-1 text-sm text-gray-600">
                كل تقييم يخضع للمراجعة قبل نشره لضمان مصداقية الآراء.
              </p>
            </div>
            {displayReviews.length > 0 && (
              <div className="flex items-center gap-2">
                <Stars rating={displayReviews.reduce((sum, review) => sum + review.rating, 0) / displayReviews.length} />
                <span className="text-sm text-gray-600">({displayReviews.length})</span>
              </div>
            )}
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              {displayReviews.length === 0 ? (
                <p className="rounded-brand border border-dashed border-black/10 bg-white p-6 text-center text-sm text-gray-500">
                  لا توجد تقييمات منشورة بعد — كوني أول من تشارك تجربتها.
                </p>
              ) : (
                displayReviews.map((review) => (
                  <article key={review.id} className="rounded-brand border border-black/5 bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Stars rating={review.rating} size="sm" />
                        <span className="text-sm font-bold text-primary-900">{review.name}</span>
                      </div>
                      <time className="numeric text-xs text-gray-400" dateTime={review.date}>
                        {review.date}
                      </time>
                    </div>
                    <p className="mt-3 text-sm leading-7 text-gray-700">«{review.comment}»</p>
                  </article>
                ))
              )}
            </div>

            <RoutineAndPrepCard item={item} allItems={effectiveItems.length > 0 ? effectiveItems : [item]} />

          <ReviewForm itemId={item.id} itemName={item.name} />
          </div>
        </section>
      </div>
    </main>
  )
}
