"use client"

import { useWishlist } from "@/lib/store/wishlist"

export function WishlistButton({
  itemId,
  className = "",
}: {
  itemId: string | number
  className?: string
}) {
  const { has, toggle } = useWishlist()
  const active = has(itemId)

  return (
    <button
      type="button"
      onClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
        toggle(itemId)
      }}
      aria-label={active ? "إزالة من المفضلة" : "إضافة للمفضلة"}
      title={active ? "في المفضلة" : "أضيفي للمفضلة"}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition ${
        active
          ? "border-rose-200 bg-rose-50 text-rose-600"
          : "border-white/80 bg-white/90 text-gray-500 hover:text-rose-500"
      } shadow-sm backdrop-blur-sm ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
    </button>
  )
}
