import { notFound } from "next/navigation"
import { ItemDetail } from "@/components/storefront/ItemDetail"
import { getMiradItem, getReviewsForItem, miradProducts } from "@/lib/catalog/mirad"

export const dynamicParams = false

export function generateStaticParams() {
  return miradProducts.map((item) => ({ id: String(item.id) }))
}

export function generateMetadata({ params }: { params: { id: string } }) {
  const item = getMiradItem(Number(params.id))
  if (!item) return { title: "منتج غير موجود" }
  return {
    title: item.name,
    description: item.description,
  }
}

export default function ProductDetailPage({ params }: { params: { id: string } }) {
  const item = getMiradItem(Number(params.id))

  if (!item || item.type !== "product" || item.availability === "hidden") {
    notFound()
  }

  const reviews = getReviewsForItem(item.id)

  return (
    <ItemDetail
      item={item}
      reviews={reviews}
      backHref="/products/"
      backLabel="كل المنتجات"
    />
  )
}
