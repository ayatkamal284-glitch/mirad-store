import { Almarai, Amiri, Cairo, IBM_Plex_Sans_Arabic, Noto_Kufi_Arabic } from "next/font/google"
import { StoreHeader } from "@/components/storefront/StoreHeader"
import { StoreFooter } from "@/components/storefront/StoreFooter"
import { StoreDataSync } from "@/components/storefront/StoreDataSync"
import { BrandGateway } from "@/components/storefront/BrandGateway"
import { BrandDocumentSync } from "@/components/storefront/BrandDocumentSync"
import { FloatingContactButtons } from "@/components/storefront/FloatingContactButtons"

// خطوط المتجر فقط: كل شكل له خط عربي مختلف، ولا تتأثر لوحة التحكم.
const cairo = Cairo({ subsets: ["arabic"], weight: ["400", "700"], variable: "--font-cairo", display: "swap" })
const plexArabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "700"], variable: "--font-plex-arabic", display: "swap", preload: false })
const almarai = Almarai({ subsets: ["arabic"], weight: ["400", "700"], variable: "--font-almarai", display: "swap", preload: false })
// Readex Pro خط متغيّر الأوزان يفشل تحليله في next/font أثناء البناء على بيئة Cloudflare
// (TypeError: Cannot read properties of null)، فاستُخدم Amiri العربي الثابت الأوزان
// مع الإبقاء على نفس اسم متغيّر CSS (--font-readex) فلا يتغيّر أي كود آخر.
const readex = Amiri({ subsets: ["arabic"], weight: ["400", "700"], variable: "--font-readex", display: "swap", preload: false })
const kufi = Noto_Kufi_Arabic({ subsets: ["arabic"], weight: ["400", "700"], variable: "--font-kufi", display: "swap", preload: false })

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`storefront flex min-h-screen flex-col bg-surface ${cairo.variable} ${plexArabic.variable} ${almarai.variable} ${readex.variable} ${kufi.variable}`}
    >
      <script
        dangerouslySetInnerHTML={{
          __html:
            "try{var b=localStorage.getItem('mirad_active_brand');if(b)document.documentElement.dataset.brand=b;var k=b&&b!=='mirad'?'mirad_layout_theme_'+b:'mirad_layout_theme';var t=localStorage.getItem(k);if(t)document.documentElement.dataset.theme=t}catch(e){}",
        }}
      />
      <StoreDataSync />
      <BrandDocumentSync />
      <BrandGateway />
      <StoreHeader />
      <div id="main-content" className="flex-1">
        {children}
      </div>
      <StoreFooter />
      <FloatingContactButtons />
    </div>
  )
}
