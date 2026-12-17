"use client"

import Link from "next/link"
import { useState } from "react"
import type { MiradItem } from "@/lib/catalog/mirad"
import {
  formatEGP,
  getDefaultVariant,
  getDiscountPercent,
  getItemImages,
  getItemStock,
} from "@/lib/catalog/mirad"
import { getItemHref } from "@/lib/catalog/store"
import { isDreyyooSection } from "@/lib/catalog/dreyyoo"
import { QuickAddButton } from "./QuickAddButton"
import { CardImageCarousel } from "./CardImageCarousel"
import { usePageField } from "@/lib/store/page-content"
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

export function ProductCard({ item }: { item: MiradItem }) {
  const [variantId, setVariantId] = useState(item.variants[0]?.id ?? "")
  const variant =
    item.variants.find((entry) => entry.id === variantId) ?? getDefaultVariant(item)
  const discount = getDiscountPercent(variant.price, variant.compare_at_price)
  const stock = getItemStock(item)
  const available = item.availability === "available" && stock > 0
  const hidden = item.availability === "hidden"
  const href = getItemHref(item)
  const itemBrand = isDreyyooSection(item.section) ? "DrEyYoO" : "مِيرَاد"
  const availableLabel = usePageField("products", "availableBadge")
  const outOfStockLabel = usePageField("products", "outOfStockBadge")

  if (hidden) return null

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-brand border border-black/5 bg-white shadow-sm transition-shadow duration-300 hover:shadow-lg">
      <CardImageCarousel
        href={href}
        images={getItemImages(item)}
        alt={`${item.name} — ${itemBrand}`}
        heightClass="h-52"
        badge={
          <>
            <span className="pointer-events-none absolute right-3 top-3 z-10 rounded-full bg-primary-900/90 px-3 py-1 text-[11px] font-bold text-white">
              {SECTION_LABELS[item.section]}
            </span>
            {discount !== null && (
              <span className="pointer-events-none absolute left-12 top-3 z-10 rounded-full bg-accent-500 px-3 py-1 text-[11px] font-bold text-primary-950">
                خصم {discount}%
              </span>
            )}
            <WishlistButton itemId={item.id} className="absolute left-3 top-3 z-20" />
          </>
        }
      />

      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-lg font-bold text-primary-950">
          <Link href={href} className="hover:text-primary-600">
            {item.name}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-2 text-sm leading-6 text-gray-600">{item.tagline}</p>

        <div className="mt-3 flex flex-wrap items-baseline gap-2">
          <span className="text-2xl font-bold text-primary-800">{formatEGP(variant.price)}</span>
          {variant.compare_at_price && (
            <span className="text-sm text-gray-400 line-through">{formatEGP(variant.compare_at_price)}</span>
          )}
        </div>

        <div className="mt-3 flex items-center gap-2">
          {available ? (
            <span className="rounded-full bg-primary-100 px-3 py-1 text-xs font-bold text-primary-800">{availableLabel}</span>
          ) : (
            <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-700">{outOfStockLabel}</span>
          )}
          {item.free_shipping && (
            <span className="rounded-full bg-accent-100 px-3 py-1 text-xs font-bold text-accent-800">شحن مجاني</span>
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
            className="flex-1 rounded-brand bg-primary-800 px-3 py-2 text-center text-sm font-bold text-white transition-colors hover:bg-primary-700"
          >
            التفاصيل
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

        <QuickAddButton
          item={item}
          variantId={variantId}
          onVariantChange={setVariantId}
        />
      </div>
    </article>
  )
}
