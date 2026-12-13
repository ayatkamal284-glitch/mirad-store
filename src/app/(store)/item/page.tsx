"use client"

/**
 * صفحة تفاصيل عامة للأصناف المضافة من لوحة التحكم.
 * المسارات الثابتة `/products/[id]/` و`/packages/[id]/` تبقى للعناصر الأساسية،
 * وهذه الصفحة تخدم أي عنصر جديد عبر `?id=` دون الحاجة لإعادة بناء.
 */

import Link from "next/link"
import { Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { ItemDetail } from "@/components/storefront/ItemDetail"
import { useEffectiveCatalog } from "@/lib/catalog/store"
import { getApprovedReviewsForItem } from "@/lib/reviews/store"

function ItemView() {
  const searchParams = useSearchParams()
  const id = Number(searchParams.get("id"))
  const { items, ready } = useEffectiveCatalog()
  const item = items.find((entry) => entry.id === id)

  if (!ready) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-gray-500">
        جارٍ تحميل الصنف…
      </div>
    )
  }

  if (!item) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="rounded-brand border border-black/5 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-primary-950">الصنف غير موجود</h1>
          <p className="mt-2 text-sm text-gray-600">
            ربما تم حذفه أو إخفاؤه من إدارة المتجر.
          </p>
          <Link href="/products/" className="btn-primary mt-5">
            تصفّحي المنتجات
          </Link>
        </div>
      </div>
    )
  }

  const isPackage = item.type === "package"
  return (
    <ItemDetail
      item={item}
      reviews={getApprovedReviewsForItem(item.id)}
      backHref={isPackage ? "/packages/" : "/products/"}
      backLabel={isPackage ? "كل الباكدجات" : "كل المنتجات"}
    />
  )
}

export default function ItemPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-gray-500">
          جارٍ التحميل…
        </div>
      }
    >
      <ItemView />
    </Suspense>
  )
}
