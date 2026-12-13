import { notFound } from "next/navigation"
import { ItemDetail } from "@/components/storefront/ItemDetail"
import { getMiradItem, getReviewsForItem, miradPackages } from "@/lib/catalog/mirad"

export const dynamicParams = false

export function generateStaticParams() {
  return miradPackages.map((item) => ({ id: String(item.id) }))
}

export function generateMetadata({ params }: { params: { id: string } }) {
  const item = getMiradItem(Number(params.id))
  if (!item) return { title: "باكدج غير موجود" }
  return {
    title: item.name,
    description: item.description,
  }
}

export default function PackageDetailPage({ params }: { params: { id: string } }) {
  const item = getMiradItem(Number(params.id))

  if (!item || item.type !== "package" || item.availability === "hidden") {
    notFound()
  }

  const reviews = getReviewsForItem(item.id)

  return (
    <ItemDetail
      item={item}
      reviews={reviews}
      backHref="/packages/"
      backLabel="كل الباكدجات"
    />
  )
}
