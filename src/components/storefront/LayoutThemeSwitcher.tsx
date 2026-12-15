"use client"

/**
 * تحكم صغير لتبديل شكل التخطيط (theme1 إلى theme5) لكل براند على حدة.
 * المعاينة محلية فورية، ويُحفظ الشكل المعتمد على الخادم للبراند إن وُجدت جلسة مشرفة.
 */

import { useState } from "react"
import { putJson } from "@/lib/api/client"
import { getActiveBrand } from "@/lib/brand/brand"
import {
  LAYOUT_THEMES,
  saveLayoutTheme,
  useLayoutTheme,
  type LayoutThemeId,
} from "@/lib/theme/layout-theme"

export function LayoutThemeSwitcher() {
  const theme = useLayoutTheme()
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle")

  const choose = async (id: LayoutThemeId) => {
    saveLayoutTheme(id)
    setStatus("saving")
    const result = await putJson("/api/admin/layout-theme", {
      brand: getActiveBrand(),
      theme: id,
    })
    setStatus(result.ok ? "saved" : "error")
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <div
        className="flex items-center gap-0.5 rounded-full border border-primary-700 bg-primary-900/60 p-0.5"
        role="group"
        aria-label="شكل التخطيط"
      >
        {LAYOUT_THEMES.map((entry) => (
          <button
            key={entry.id}
            type="button"
            onClick={() => void choose(entry.id)}
            aria-pressed={theme === entry.id}
            title={entry.description}
            className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
              theme === entry.id
                ? "bg-accent-500 text-primary-950"
                : "text-primary-100 hover:bg-primary-800 hover:text-white"
            }`}
          >
            {entry.label}
          </button>
        ))}
      </div>
      {status === "saving" ? (
        <span className="text-[10px] text-primary-200">جارٍ الحفظ...</span>
      ) : null}
      {status === "saved" ? (
        <span className="text-[10px] font-bold text-green-300">محفوظ للبراند</span>
      ) : null}
      {status === "error" ? (
        <span className="text-[10px] font-bold text-amber-300">معاينة محلية فقط</span>
      ) : null}
    </div>
  )
}
