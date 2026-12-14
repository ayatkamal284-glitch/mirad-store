"use client"

/**
 * منتقي إيموجي سريع داخل المحرر المباشر:
 * زر صغير يفتح شبكة مصنّفة، ونقرة واحدة تُدرج الرمز في موضع المؤشر.
 */

import { useState } from "react"
import { EMOJI_GROUPS } from "@/lib/store/emoji"

export function EmojiPicker({
  onPick,
  label = "إدراج إيموجي",
}: {
  onPick: (emoji: string) => void
  label?: string
}) {
  const [open, setOpen] = useState(false)
  const [group, setGroup] = useState(0)

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="rounded-brand border border-primary-200 bg-primary-50 px-3 py-1.5 text-xs font-bold text-primary-800 hover:bg-primary-100"
        aria-expanded={open}
        aria-label={label}
      >
        {label}
      </button>
      {open ? (
        <div className="absolute z-30 mt-2 w-72 rounded-brand border border-gray-200 bg-white p-3 shadow-xl">
          <div className="mb-2 flex flex-wrap gap-1">
            {EMOJI_GROUPS.map((entry, index) => (
              <button
                key={entry.label}
                type="button"
                onClick={() => setGroup(index)}
                className={`rounded-full px-2 py-1 text-[11px] font-bold ${
                  group === index
                    ? "bg-primary-700 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {entry.label}
              </button>
            ))}
          </div>
          <div className="grid max-h-44 grid-cols-8 gap-1 overflow-y-auto">
            {EMOJI_GROUPS[group].emojis.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => onPick(emoji)}
                className="rounded p-1 text-lg leading-none hover:bg-primary-50"
                aria-label={`إدراج ${emoji}`}
              >
                {emoji}
              </button>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-[10px] text-gray-400">تُدرج عند موضع المؤشر</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[11px] font-bold text-primary-700 hover:underline"
            >
              إغلاق
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
