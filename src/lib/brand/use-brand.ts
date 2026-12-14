"use client"

/**
 * خطافات البراند النشط في مكوّنات العميل فقط.
 * (الدوال النقية في brand.ts ليعمل استيرادها داخل Route Handlers).
 */

import { useEffect, useState } from "react"
import {
  BRANDS,
  BRAND_UPDATED_EVENT,
  readActiveBrand,
  type BrandId,
} from "@/lib/brand/brand"
import { hexToRgbTriplet } from "@/lib/theme"

/** حالة البراند النشط في مكوّنات العميل (ready=false أثناء أول رسم). */
export function useActiveBrand(): { brand: BrandId | null; ready: boolean } {
  const [brand, setBrand] = useState<BrandId | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const sync = () => {
      setBrand(readActiveBrand())
      setReady(true)
    }
    sync()
    window.addEventListener(BRAND_UPDATED_EVENT, sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener(BRAND_UPDATED_EVENT, sync)
      window.removeEventListener("storage", sync)
    }
  }, [])

  return { brand, ready }
}

/** يطبّق ألوان البراند النشط على متغيّرات CSS في الصفحة. */
export function useBrandThemeSync(brand: BrandId | null): void {
  useEffect(() => {
    if (!brand || typeof document === "undefined") return
    const theme = BRANDS[brand].theme
    const root = document.documentElement
    const set = (key: string, value: string) => root.style.setProperty(key, value)
    for (const [step, hex] of Object.entries(theme.colors.primary)) {
      set(`--color-primary-${step}`, hexToRgbTriplet(hex))
    }
    for (const [step, hex] of Object.entries(theme.colors.accent)) {
      set(`--color-accent-${step}`, hexToRgbTriplet(hex))
    }
    set("--color-surface", hexToRgbTriplet(theme.colors.surface))
    set("--color-ink", hexToRgbTriplet(theme.colors.ink))
  }, [brand])
}
