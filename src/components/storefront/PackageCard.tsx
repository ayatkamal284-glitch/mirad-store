import Link from "next/link"
import type { MiradItem } from "@/lib/catalog/mirad"
import { formatEGP, getDefaultVariant, getItemStock } from "@/lib/catalog/mirad"
import { getItemHref } from "@/lib/catalog/store"
import { isDreyyooSection } from "@/lib/catalog/dreyyoo"
import { QuickAddButton } from "./QuickAddButton"
import { BookProgramButton } from "./BookProgramButton"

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

  if (hidden) return null

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-brand border border-accent-200 bg-white shadow-sm transition-shadow duration-300 hover:shadow-lg">
      <Link href={href} className="relative block overflow-hidden bg-primary-50">
        <img
          src={item.image_url}
          alt={`${item.name} — ${brandName}`}
          className="h-56 w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <span className="absolute right-3 top-3 rounded-full bg-primary-950/90 px-3 py-1 text-[11px] font-bold text-accent-300">
          {badge}
        </span>
        {item.free_shipping && (
          <span className="absolute left-3 top-3 rounded-full bg-accent-500 px-3 py-1 text-[11px] font-bold text-primary-950">
            شحن مجاني
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-xl font-bold text-primary-950">
          <Link href={href} className="hover:text-primary-600">
            {item.name}
          </Link>
        </h3>
        <p className="mt-1 text-sm leading-6 text-gray-600">{item.tagline}</p>

        <div className="mt-3 flex flex-wrap items-baseline gap-2">
          <span className="text-2xl font-bold text-primary-800">{formatEGP(variant.price)}</span>
          {variant.compare_at_price && variant.compare_at_price > variant.price ? (
            <span className="text-sm text-gray-400 line-through">
              {formatEGP(variant.compare_at_price)}
            </span>
          ) : null}
          {!item.free_shipping && (
            <span className="text-xs text-gray-500">+ الشحن</span>
          )}
        </div>

        <ul className="mt-3 space-y-1 text-xs text-gray-600">
          {item.package_contents.slice(0, 4).map((content) => (
            <li key={content} className="flex items-start gap-1">
              <span className="text-accent-600" aria-hidden="true">✓</span>
              <span>{content}</span>
            </li>
          ))}
          {item.package_contents.length > 4 && (
            <li className="text-primary-600">+ {item.package_contents.length - 4} عناصر أخرى</li>
          )}
        </ul>

        <div className="mt-3">
          {available ? (
            <span className="rounded-full bg-primary-100 px-3 py-1 text-xs font-bold text-primary-800">متوفر</span>
          ) : (
            <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-700">نفذت الكمية</span>
          )}
        </div>

        <div className="mt-4 flex gap-2 pt-1">
          <Link
            href={href}
            className="flex-1 rounded-brand bg-primary-900 px-3 py-2 text-center text-sm font-bold text-white transition-colors hover:bg-primary-700"
          >
            تفاصيل الباكدج
          </Link>
          {showQuickAdd ? (
            item.section === "online-programs" ? (
              <BookProgramButton item={item} />
            ) : (
              <QuickAddButton item={item} />
            )
          ) : null}
          {!available && (
            <Link
              href={`${href}#notify`}
              className="rounded-brand border border-accent-500 px-3 py-2 text-center text-sm font-bold text-accent-700 transition-colors hover:bg-accent-50"
            >
              أعلمني
            </Link>
          )}
        </div>
      </div>
    </article>
  )
}
