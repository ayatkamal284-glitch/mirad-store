/**
 * أنواع نظام الثيمات (Brand Themes)
 * كل براند يملك هوية بصرية مستقلة، والواجهة تقرأ الألوان من متغيّرات CSS
 * حتى لا تحتاج المكوّنات إلى أي شرط على اسم البراند.
 */

export type BrandId = "mirad" | "dreyyoo"

export type ColorScale = {
  50: string
  100: string
  200: string
  300: string
  400: string
  500: string
  600: string
  700: string
  800: string
  900: string
  950: string
}

export type BrandTheme = {
  id: BrandId
  nameAr: string
  nameEn: string
  tagline: string
  logoUrl: string
  fontFamily: string
  colors: {
    primary: ColorScale
    accent: ColorScale
    surface: string
    ink: string
  }
}

export type BrandThemeCssVars = Record<`--${string}`, string>
