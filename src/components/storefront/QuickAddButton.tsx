"use client"

/**
 * إضافة سريعة للسلة من الكارت دون مغادرة الصفحة.
 * يدعم اختيار المقاس/الخيار المتاح إن وُجد أكثر من متغيّر.
 */

import { useState } from "react"
import type { MiradItem } from "@/lib/catalog/mirad"
import { addToCart, createCartItem } from "@/lib/cart/cart"

export function QuickAddButton({
  item,
  variantId: controlledId,
  onVariantChange,
}: {
  item: MiradItem
  variantId?: string
  onVariantChange?: (id: string) => void
}) {
  const [added, setAdded] = useState(false)
  const [internalId, setInternalId] = useState(item.variants[0]?.id ?? "")
  const variantId = controlledId ?? internalId
  const setVariantId = onVariantChange ?? setInternalId
  const variant = item.variants.find((entry) => entry.id === variantId) ?? item.variants[0]
  // فحص مخزون المتغيّر المختار تحديداً وليس إجمالي الصنف.
  const available = item.availability === "available" && (variant?.stock_quantity ?? 0) > 0

  if (!variant) return null

  const handleAdd = () => {
    if (!available) return
    addToCart(createCartItem(item, variant, 1))
    setAdded(true)
    window.setTimeout(() => setAdded(false), 1600)
  }

  return (
    <div className="mt-2 space-y-1.5">
      {item.variants.length > 1 ? (
        <select
          value={variantId}
          onChange={(event) => setVariantId(event.target.value)}
          className="input-field py-1 text-xs"
          aria-label={`اختيار ${item.name}`}
        >
          {item.variants.map((entry) => (
            <option key={entry.id} value={entry.id}>
              {entry.label}
            </option>
          ))}
        </select>
      ) : (
        <p className="text-[11px] font-medium text-gray-500">{variant.label}</p>
      )}
      <button
        type="button"
        onClick={handleAdd}
        disabled={!available}
        className={`w-full rounded-brand px-3 py-2 text-center text-sm font-bold transition-colors ${
          available
            ? "bg-primary-800 text-white hover:bg-primary-700"
            : "cursor-not-allowed bg-gray-200 text-gray-500"
        }`}
      >
        {added ? "أُضيف للسلة" : available ? "أضيفي للسلة" : "غير متوفر"}
      </button>
    </div>
  )
}
