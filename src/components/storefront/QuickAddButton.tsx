"use client"

/**
 * زر إضافة سريعة للسلة — يظهر في بطاقات DrEyYoO فقط.
 * بطاقات مِيرَاد تبقى كما هي دون تغيير.
 */

import { useState } from "react"
import type { MiradItem } from "@/lib/catalog/mirad"
import { getDefaultVariant, getItemStock } from "@/lib/catalog/mirad"
import { addToCart, createCartItem } from "@/lib/cart/cart"

export function QuickAddButton({ item }: { item: MiradItem }) {
  const [added, setAdded] = useState(false)
  const variant = getDefaultVariant(item)
  const available = item.availability === "available" && getItemStock(item) > 0

  const handleAdd = () => {
    if (!available) return
    addToCart(createCartItem(item, variant, 1))
    setAdded(true)
    window.setTimeout(() => setAdded(false), 1600)
  }

  return (
    <button
      type="button"
      onClick={handleAdd}
      disabled={!available}
      className={`flex-1 rounded-brand px-3 py-2 text-center text-sm font-bold transition-colors ${
        available
          ? "bg-primary-800 text-white hover:bg-primary-700"
          : "cursor-not-allowed bg-gray-200 text-gray-500"
      }`}
    >
      {added ? "أُضيف للسلة" : available ? "أضيفي للسلة" : "غير متوفر"}
    </button>
  )
}
