"use client"

/**
 * زر «احجزي دلوقتي» للبرامج الأونلاين:
 * يضيف البرنامج للسلة ثم ينقل مباشرة إلى إتمام الطلب/الحجز.
 */

import { useRouter } from "next/navigation"
import type { MiradItem } from "@/lib/catalog/mirad"
import { getDefaultVariant } from "@/lib/catalog/mirad"
import { addToCart, createCartItem } from "@/lib/cart/cart"

export function BookProgramButton({ item }: { item: MiradItem }) {
  const router = useRouter()
  const variant = getDefaultVariant(item)
  const available = item.availability === "available"

  return (
    <button
      type="button"
      disabled={!available}
      onClick={() => {
        if (!available) return
        addToCart(createCartItem(item, variant, 1))
        router.push("/checkout/")
      }}
      className={`mt-2 w-full rounded-brand px-3 py-2 text-center text-sm font-bold transition-colors ${
        available
          ? "bg-accent-500 text-primary-950 hover:bg-accent-400"
          : "cursor-not-allowed bg-gray-200 text-gray-500"
      }`}
    >
      احجزي دلوقتي
    </button>
  )
}
