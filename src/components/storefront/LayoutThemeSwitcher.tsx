"use client"

/** تحكم صغير لتبديل شكل التخطيط (theme1 / theme2) لكل براند على حدة. */

import { LAYOUT_THEMES, saveLayoutTheme, useLayoutTheme } from "@/lib/theme/layout-theme"

export function LayoutThemeSwitcher() {
  const theme = useLayoutTheme()

  return (
    <div
      className="flex items-center gap-0.5 rounded-full border border-primary-700 bg-primary-900/60 p-0.5"
      role="group"
      aria-label="شكل التخطيط"
    >
      {LAYOUT_THEMES.map((entry) => (
        <button
          key={entry.id}
          type="button"
          onClick={() => saveLayoutTheme(entry.id)}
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
  )
}
