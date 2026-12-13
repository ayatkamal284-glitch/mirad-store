import type { BrandId, BrandTheme, BrandThemeCssVars, ColorScale } from "./types"
import { miradTheme } from "./mirad"
import { dreyyooTheme } from "./dreyyoo"

export type { BrandId, BrandTheme, BrandThemeCssVars, ColorScale }
export { miradTheme, dreyyooTheme }

/** البراند النشط حالياً — إطلاق مِيرَاد أولاً */
export const DEFAULT_BRAND_ID: BrandId = "mirad"

export const BRAND_THEMES: Record<BrandId, BrandTheme> = {
  mirad: miradTheme,
  dreyyoo: dreyyooTheme,
}

/** يعيد ثيم البراند مع الرجوع الآمن إلى مِيرَاد */
export function getBrandTheme(brandId: string | null | undefined): BrandTheme {
  if (brandId && brandId in BRAND_THEMES) {
    return BRAND_THEMES[brandId as BrandId]
  }
  return BRAND_THEMES[DEFAULT_BRAND_ID]
}

/** تحويل #RRGGBB إلى "R G B" لتستخدمه متغيّرات Tailwind */
export function hexToRgbTriplet(hex: string): string {
  const normalized = hex.replace("#", "").trim()
  const full =
    normalized.length === 3
      ? normalized
          .split("")
          .map((char) => char + char)
          .join("")
      : normalized

  const r = parseInt(full.slice(0, 2), 16)
  const g = parseInt(full.slice(2, 4), 16)
  const b = parseInt(full.slice(4, 6), 16)
  return `${r} ${g} ${b}`
}

function scaleToVars(prefix: string, scale: ColorScale): BrandThemeCssVars {
  const vars: BrandThemeCssVars = {}
  for (const [step, hex] of Object.entries(scale)) {
    vars[`--color-${prefix}-${step}`] = hexToRgbTriplet(hex)
  }
  return vars
}

/** يولّد متغيّرات CSS للثيم لتُحقن في :root أو في عنصر محدد */
export function themeToCssVars(theme: BrandTheme): BrandThemeCssVars {
  return {
    ...scaleToVars("primary", theme.colors.primary),
    ...scaleToVars("accent", theme.colors.accent),
    "--color-surface": hexToRgbTriplet(theme.colors.surface),
    "--color-ink": hexToRgbTriplet(theme.colors.ink),
    "--font-arabic": theme.fontFamily,
  }
}

/** نص CSS جاهز للحقن في <style> */
export function themeToCssString(theme: BrandTheme): string {
  const vars = themeToCssVars(theme)
  const body = Object.entries(vars)
    .map(([key, value]) => `${key}: ${value};`)
    .join("\n")
  return `:root {\n${body}\n}`
}
