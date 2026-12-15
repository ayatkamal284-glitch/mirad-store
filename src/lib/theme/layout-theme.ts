/**
 * أشكال التخطيط (Layout Themes) — منفصلة تماماً عن هوية البراند (data-brand).
 * كل براند يحفظ شكله المفضّل في مفتاح تخزين خاص به.
 */

import { useEffect, useState } from "react"
import { BRAND_UPDATED_EVENT, brandScopedKey } from "@/lib/brand/brand"

export type LayoutThemeId = "theme1" | "theme2" | "theme3"

export const LAYOUT_THEMES: Array<{
  id: LayoutThemeId
  label: string
  description: string
}> = [
  { id: "theme1", label: "الشكل 1", description: "الشكل الحالي المتوازن." },
  {
    id: "theme2",
    label: "الشكل 2",
    description: "طابع عملي منظم وواضح للقراءة والشراء.",
  },
  {
    id: "theme3",
    label: "الشكل 3",
    description: "طابع ناعم ومريح بصرياً.",
  },
]

export const LAYOUT_THEME_KEY = "mirad_layout_theme"
export const LAYOUT_THEME_EVENT = "mirad:layout-theme-updated"

export function readLayoutTheme(): LayoutThemeId {
  if (typeof window === "undefined") return "theme1"
  try {
    const raw = window.localStorage.getItem(brandScopedKey(LAYOUT_THEME_KEY))
    return raw === "theme2" || raw === "theme3" ? raw : "theme1"
  } catch {
    return "theme1"
  }
}

export function saveLayoutTheme(theme: LayoutThemeId): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(brandScopedKey(LAYOUT_THEME_KEY), theme)
    window.dispatchEvent(new Event(LAYOUT_THEME_EVENT))
  } catch {
    // تجاهل
  }
}

/** شكل التخطيط النشط في مكوّنات العميل (يتبع البراند النشط). */
export function useLayoutTheme(): LayoutThemeId {
  const [theme, setTheme] = useState<LayoutThemeId>("theme1")

  useEffect(() => {
    const sync = () => setTheme(readLayoutTheme())
    sync()
    window.addEventListener(LAYOUT_THEME_EVENT, sync)
    window.addEventListener(BRAND_UPDATED_EVENT, sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener(LAYOUT_THEME_EVENT, sync)
      window.removeEventListener(BRAND_UPDATED_EVENT, sync)
      window.removeEventListener("storage", sync)
    }
  }, [])

  return theme
}
