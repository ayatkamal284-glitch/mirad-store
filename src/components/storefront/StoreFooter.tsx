"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { PhoneIcon } from "@/components/ui/Icons"
import {
  DEFAULT_STORE_CONTENT,
  STORE_CONTENT_UPDATED_EVENT,
  formatPhoneDisplay,
  readStoreContent,
  whatsAppUrlFrom,
  type StoreContentSettings,
} from "@/lib/store/settings"
import { usePageField } from "@/lib/store/page-content"
import { BRANDS } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"
import { safeHref } from "@/lib/security/urls"
import { LayoutThemeSwitcher } from "./LayoutThemeSwitcher"

export function StoreFooter() {
  const [content, setContent] = useState<StoreContentSettings>(DEFAULT_STORE_CONTENT)
  const { brand } = useActiveBrand()
  const brandInfo = BRANDS[brand ?? "mirad"]
  const instagramUrl = safeHref(content.instagramUrl)
  const facebookUrl = safeHref(content.facebookUrl)
  const footerAbout = usePageField("site", "footerAbout")
  const footerTagline = usePageField("site", "footerTagline")
  const footerBrandLine = usePageField("site", "footerBrandLine")
  const footerQuickTitle = usePageField("site", "footerQuickTitle")
  const footerSectionsTitle = usePageField("site", "footerSectionsTitle")
  const footerContactTitle = usePageField("site", "footerContactTitle")
  const footerRights = usePageField("site", "footerRights")
  const navAbout = usePageField("site", "navAbout")

  useEffect(() => {
    const sync = () => setContent(readStoreContent())
    sync()
    window.addEventListener(STORE_CONTENT_UPDATED_EVENT, sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener(STORE_CONTENT_UPDATED_EVENT, sync)
      window.removeEventListener("storage", sync)
    }
  }, [])

  return (
    <footer className="mt-16 bg-primary-950 text-primary-100">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        {/* الهوية */}
        <div>
          <div className="flex items-center gap-3">
            <img
              src={brandInfo.logoUrl}
              alt={`شعار ${brandInfo.nameAr}`}
              className={`h-12 w-12 rounded-full border-2 border-accent-400 ${
                (brand ?? "mirad") === "dreyyoo"
                  ? "bg-white object-contain p-0.5"
                  : "object-cover"
              }`}
            />
            <div>
              <p className="text-lg font-bold text-white">{brandInfo.nameAr}</p>
              <p className="text-xs text-primary-200">{footerBrandLine}</p>
            </div>
          </div>
          <p className="mt-4 text-sm leading-7 text-primary-200">
            {footerAbout}
          </p>
        </div>

        {/* روابط سريعة */}
        <div>
          <h2 className="mb-4 text-sm font-bold text-accent-300">{footerQuickTitle}</h2>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-white" href="/">الرئيسية</Link></li>
            <li><Link className="hover:text-white" href="/products/">المنتجات</Link></li>
            <li><Link className="hover:text-white" href="/packages/">الباكدجات</Link></li>
            <li><Link className="hover:text-white" href="/about/">{navAbout}</Link></li>
            <li><Link className="hover:text-white" href="/policies/">الشحن والاستبدال</Link></li>
          </ul>
        </div>

        {/* الأقسام */}
        <div>
          <h2 className="mb-4 text-sm font-bold text-accent-300">{footerSectionsTitle}</h2>
          <ul className="space-y-2 text-sm">
            {(brand ?? "mirad") === "dreyyoo" ? (
              <>
                <li><Link className="hover:text-white" href="/products/#herbal-blends">المشروبات العشبية</Link></li>
                <li><Link className="hover:text-white" href="/products/#single-herbs">أعشاب مفردة</Link></li>
                <li><Link className="hover:text-white" href="/products/#care-snacks">روتينك الخارجي</Link></li>
                <li><Link className="hover:text-white" href="/packages/#online-programs">البرامج الأونلاين</Link></li>
              </>
            ) : (
              <>
                <li><Link className="hover:text-white" href="/products/#hair">العناية بالشعر</Link></li>
                <li><Link className="hover:text-white" href="/products/#skin">العناية بالبشرة</Link></li>
                <li><Link className="hover:text-white" href="/products/#body">العناية بالجسم</Link></li>
                <li><Link className="hover:text-white" href="/packages/">الباكدجات</Link></li>
              </>
            )}
          </ul>
        </div>

        {/* التواصل */}
        <div>
          <h2 className="mb-4 text-sm font-bold text-accent-300">{footerContactTitle}</h2>
          <ul className="space-y-3 text-sm">
            <li>
              <a className="flex items-center gap-2 hover:text-white" href={whatsAppUrlFrom(content.whatsappNumber)} target="_blank" rel="noopener noreferrer">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary-800" aria-hidden="true"><PhoneIcon className="h-4 w-4" /></span>
                <span dir="ltr" className="numeric">{formatPhoneDisplay(content.whatsappNumber)}</span>
              </a>
            </li>
            {instagramUrl ? (
              <li>
                <a className="flex items-center gap-2 hover:text-white" href={instagramUrl} target="_blank" rel="noopener noreferrer">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary-800" aria-hidden="true">◎</span>
                  إنستغرام
                </a>
              </li>
            ) : null}
            {facebookUrl ? (
              <li>
                <a className="flex items-center gap-2 hover:text-white" href={facebookUrl} target="_blank" rel="noopener noreferrer">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary-800" aria-hidden="true">f</span>
                  فيسبوك
                </a>
              </li>
            ) : null}
          </ul>
        </div>
      </div>

      <div className="border-t border-primary-800">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-primary-300 sm:flex-row">
          <p>© {new Date().getFullYear()} {brandInfo.nameAr} — {footerRights}</p>
          <p>{footerTagline}</p>
          <LayoutThemeSwitcher />
        </div>
      </div>
    </footer>
  )
}
