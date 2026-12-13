import type { Metadata, Viewport } from "next"
import "./globals.css"
import { DEFAULT_BRAND_ID, getBrandTheme, themeToCssString } from "@/lib/theme"

const brand = getBrandTheme(DEFAULT_BRAND_ID)

export const metadata: Metadata = {
  title: {
    default: `${brand.nameAr} — متجر المنتجات والحنا`,
    template: `%s | ${brand.nameAr}`,
  },
  description: "متجر مِيرَاد الإلكتروني باللغة العربية: منتجات طبيعية، حنا، عطور، وباكدجات.",
  keywords: ["ميراد", "متجر", "حنا", "منتجات طبيعية", "باكدجات", "عطور"],
  applicationName: brand.nameAr,
}

export const viewport: Viewport = {
  themeColor: brand.colors.primary[700],
  width: "device-width",
  initialScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ar" dir="rtl" className="arabic">
      <head>
        <style
          // Brand CSS variables: keep colors in one source of truth (src/lib/theme)
          dangerouslySetInnerHTML={{ __html: themeToCssString(brand) }}
        />
      </head>
      <body className="arabic">
        <a href="#main-content" className="skip-link">
          تخطَّ إلى المحتوى
        </a>
        {children}
      </body>
    </html>
  )
}
