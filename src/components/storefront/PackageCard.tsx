import Link from "next/link"
import type { MiradItem } from "@/lib/catalog/mirad"
import { formatEGP, getDefaultVariant, getItemImages, getItemStock } from "@/lib/catalog/mirad"
import { getItemHref } from "@/lib/catalog/store"
import { isDreyyooSection } from "@/lib/catalog/dreyyoo"
import { QuickAddButton } from "./QuickAddButton"
import { BookProgramButton } from "./BookProgramButton"
import { CardImageCarousel } from "./CardImageCarousel"
import { WishlistButton } from "./WishlistButton"
import { getItemSuitabilityTags, isBeginnerFriendly } from "@/lib/catalog/badges"

export function PackageCard({
  item,
  brandName: brandNameProp,
  showQuickAdd = false,
}: {
  item: MiradItem
  brandName?: string
  showQuickAdd?: boolean
}) {
  const variant = getDefaultVariant(item)
  const stock = getItemStock(item)
  const available = item.availability === "available" && stock > 0
  const hidden = item.availability === "hidden"
  const href = getItemHref(item)
  const isDreyyoo = isDreyyooSection(item.section)
  const brandName = brandNameProp ?? (isDreyyoo ? "DrEyYoO" : "مِيرَاد")
  const badge =
    item.section === "online-programs"
      ? `برنامج ${brandName}`
      : `باكدج ${brandName}`
  const savings =
    variant.compare_at_price && variant.compare_at_price > variant.price
      ? variant.compare_at_price - variant.price
      : 0

  if (hidden) return null

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-brand border border-accent-200 bg-white shadow-sm transition-shadow duration-300 hover:shadow-lg">
      <CardImageCarousel
        href={href}
        images={getItemImages(item)}
        alt={`${item.name} — ${brandName}`}
        heightClass="h-56"
        badge={
          <>
            <WishlistButton itemId={item.id} className="absolute left-3 top-3 z-20" />
            <span className="pointer-events-none absolute right-3 top-3 z-10 rounded-full bg-primary-950/90 px-3 py-1 text-[11px] font-bold text-accent-300">
              {badge}
            </span>
            {item.free_shipping && item.section !== "online-programs" && (
              <span className="pointer-events-none absolute left-3 top-3 z-10 rounded-full bg-accent-500 px-3 py-1 text-[11px] font-bold text-primary-950">
                شحن مجاني
              </span>
            )}
          </>
        }
      />

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-xl font-bold text-primary-950">
          <Link href={href} className="hover:text-primary-600">
            {item.name}
          </Link>
        </h3>
        <p className="mt-1 text-sm leading-6 text-gray-600">{item.tagline}</p>

        <div className="mt-3 flex flex-wrap items-baseline gap-2">
          <span className="text-2xl font-bold text-primary-800">{formatEGP(variant.price)}</span>
          {savings > 0 ? (
            <>
              <span className="text-sm text-gray-400 line-through">
                {formatEGP(variant.compare_at_price as number)}
              </span>
              <span className="rounded-full bg-accent-100 px-2 py-0.5 text-[11px] font-bold text-accent-800">
                وفري {formatEGP(savings)}
              </span>
            </>
          ) : null}
          {!item.free_shipping && (
            <span className="text-xs text-gray-500">+ الشحن</span>
          )}
        </div>

        {item.package_contents.length > 0 ? (
          <div className="mt-3 rounded-brand bg-primary-50/60 p-2.5">
            <p className="mb-1 text-[11px] font-bold text-primary-900">ما الذي يشمله الباكدج؟</p>
            <ul className="space-y-1 text-xs text-gray-600">
              {item.package_contents.slice(0, 8).map((content) => (
                <li key={content} className="flex items-start gap-1">
                  <span className="text-accent-600" aria-hidden="true">✓</span>
                  <span>{content}</span>
                </li>
              ))}
              {item.package_contents.length > 8 && (
                <li className="text-primary-600">+ {item.package_contents.length - 8} عناصر أخرى</li>
              )}
            </ul>
          </div>
        ) : null}

        {item.usage_card[0] ? (
          <p className="mt-2 text-[11px] leading-6 text-gray-500">
            <span className="font-bold text-gray-700">طريقة الاستخدام: </span>
            {item.usage_card[0]}
          </p>
        ) : null}

        <div className="mt-3">
          {available ? (
            <span className="rounded-full bg-primary-100 px-3 py-1 text-xs font-bold text-primary-800">متوفر</span>
          ) : (
            <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-700">نفذت الكمية</span>
          )}
          {isBeginnerFriendly(item) && (
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">مناسب للمبتدئات</span>
          )}
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-gray-500">
          <span className="font-bold text-gray-600">مناسب لـ:</span>
          {getItemSuitabilityTags(item).map((tag) => (
            <span key={tag} className="rounded-md bg-gray-100 px-2 py-0.5 text-gray-700">
              {tag}
            </span>
          ))}
        </div>

        <div className="mt-4 flex gap-2 pt-1">
          <Link
            href={href}
            className="flex-1 rounded-brand bg-primary-900 px-3 py-2 text-center text-sm font-bold text-white transition-colors hover:bg-primary-700"
          >
            تفاصيل الباكدج
          </Link>
          {!available && (
            <Link
              href={`${href}#notify`}
              className="rounded-brand border border-accent-500 px-3 py-2 text-center text-sm font-bold text-accent-700 transition-colors hover:bg-accent-50"
            >
              أعلمني
            </Link>
          )}
        </div>

        {showQuickAdd ? (
          item.section === "online-programs" ? (
            <BookProgramButton item={item} />
          ) : (
            <QuickAddButton item={item} />
          )
        ) : null}
      </div>
    </article>
  )
}
