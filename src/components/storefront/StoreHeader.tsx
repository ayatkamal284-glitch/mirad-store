"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import {
  DEFAULT_STORE_CONTENT,
  STORE_CONTENT_UPDATED_EVENT,
  readStoreContent,
} from "@/lib/store/settings"
import { usePageField } from "@/lib/store/page-content"
import { BRANDS, BRAND_UPDATED_EVENT } from "@/lib/brand/brand"
import { useActiveBrand, useBrandThemeSync } from "@/lib/brand/use-brand"
import { BrandSwitcher } from "./BrandSwitcher"

const NAV_LINKS = [
  { href: "/", label: "الرئيسية", field: "navHome" },
  { href: "/products/", label: "المنتجات", field: "navProducts" },
  { href: "/packages/", label: "الباكدجات", field: "navPackages" },
  { href: "/about/", label: "حكاية مِيرَاد", field: "navAbout" },
  { href: "/contact/", label: "تواصل معنا", field: "navContact" },
] as const

function readCartCount(brand: "mirad" | "dreyyoo"): number {
  if (typeof window === "undefined") return 0
  try {
    const raw = window.localStorage.getItem("mirad_cart")
    if (!raw) return 0
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed?.items)) {
      return parsed.items.reduce(
        (sum: number, item: { quantity?: number; brand_id?: string }) =>
          (item.brand_id === "dreyyoo" ? "dreyyoo" : "mirad") === brand
            ? sum + (item.quantity ?? 1)
            : sum,
        0,
      )
    }
    // دعم شكل السلة البسيط { id: quantity } — بلا براند، فهو لمِيرَاد فقط.
    if (brand !== "mirad") return 0
    if (parsed && typeof parsed === "object") {
      return Object.values(parsed).reduce(
        (sum: number, qty) => sum + (typeof qty === "number" ? qty : 0),
        0,
      )
    }
    return 0
  } catch {
    return 0
  }
}

export function StoreHeader() {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const [cartCount, setCartCount] = useState(0)
  const [announcement, setAnnouncement] = useState(DEFAULT_STORE_CONTENT.announcementText)
  const { brand } = useActiveBrand()
  const brandInfo = BRANDS[brand ?? "mirad"]
  useBrandThemeSync(brand)

  // نصوص الهيدر القابلة للتعديل من «نصوص الموقع العامة».
  const tagline = usePageField("site", "headerTagline")
  const navHome = usePageField("site", "navHome")
  const navProducts = usePageField("site", "navProducts")
  const navPackages = usePageField("site", "navPackages")
  const navAbout = usePageField("site", "navAbout")
  const navContact = usePageField("site", "navContact")
  const navLabels: Record<string, string> = {
    navHome,
    navProducts,
    navPackages,
    navAbout,
    navContact,
  }
  const links = NAV_LINKS.map((link) => ({
    ...link,
    label: navLabels[link.field] || link.label,
  }))

  useEffect(() => {
    const syncContent = () => setAnnouncement(readStoreContent().announcementText)
    syncContent()
    window.addEventListener(STORE_CONTENT_UPDATED_EVENT, syncContent)
    window.addEventListener(BRAND_UPDATED_EVENT, syncContent)
    window.addEventListener("storage", syncContent)
    return () => {
      window.removeEventListener(STORE_CONTENT_UPDATED_EVENT, syncContent)
      window.removeEventListener(BRAND_UPDATED_EVENT, syncContent)
      window.removeEventListener("storage", syncContent)
    }
  }, [])

  useEffect(() => {
    const activeBrand = brand ?? "mirad"
    setCartCount(readCartCount(activeBrand))

    const update = () => setCartCount(readCartCount(activeBrand))
    window.addEventListener("storage", update)
    window.addEventListener("mirad:cart-updated", update)
    window.addEventListener(BRAND_UPDATED_EVENT, update)
    return () => {
      window.removeEventListener("storage", update)
      window.removeEventListener("mirad:cart-updated", update)
      window.removeEventListener(BRAND_UPDATED_EVENT, update)
    }
  }, [brand])

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname?.startsWith(href.replace(/\/$/, ""))

  return (
    <header className="sticky top-0 z-50 shadow-sm">
      {/* شريط الإعلان العلوي */}
      <div className="bg-accent-500 text-primary-950">
        <p className="mx-auto max-w-7xl px-4 py-2 text-center text-xs font-medium sm:text-sm">
          {announcement}
        </p>
      </div>

      <div className="bg-primary-900 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          {/* الشعار */}
          <Link href="/" className="flex min-w-0 items-center gap-3" aria-label={`${brandInfo.nameAr} — الصفحة الرئيسية`}>
            <img
              src={brandInfo.logoUrl}
              alt={`شعار ${brandInfo.nameAr}`}
              className={`h-11 w-11 shrink-0 rounded-full border-2 border-accent-400 ${
                (brand ?? "mirad") === "dreyyoo"
                  ? "bg-white object-contain p-0.5"
                  : "object-cover"
              }`}
            />
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-xl font-bold tracking-wide">{brandInfo.nameAr}</span>
              <span className="block truncate text-[11px] text-primary-100">{tagline}</span>
            </span>
          </Link>

          {/* التنقل — سطح المكتب */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="التنقل الرئيسي">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-brand px-3 py-2 text-sm font-medium transition-colors ${
                  isActive(link.href)
                    ? "bg-primary-700 text-white"
                    : "text-primary-100 hover:bg-primary-800 hover:text-white"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* الإجراءات */}
          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden lg:block">
              <BrandSwitcher compact />
            </div>
            <Link
              href="/cart/"
              className="relative inline-flex shrink-0 items-center gap-2 rounded-brand bg-accent-500 px-4 py-2 text-sm font-bold text-primary-950 transition-colors hover:bg-accent-400"
              aria-label={`سلة المشتريات، ${cartCount} عنصر`}
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l3-8H6.4M7 13L5.4 5M7 13l-2 5h12" />
                <circle cx="9" cy="21" r="1" />
                <circle cx="18" cy="21" r="1" />
              </svg>
              <span className="hidden sm:inline">السلة</span>
              {cartCount > 0 && (
                <span className="absolute -top-2 -left-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary-950 px-1 text-[11px] font-bold text-accent-300">
                  {cartCount}
                </span>
              )}
            </Link>

            {/* زر القائمة — الموبايل */}
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-brand border border-primary-700 text-white lg:hidden"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              aria-label={menuOpen ? "إغلاق القائمة" : "فتح القائمة"}
            >
              {menuOpen ? (
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
                </svg>
              ) : (
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* التنقل — الموبايل */}
        {menuOpen && (
          <nav id="mobile-nav" className="border-t border-primary-800 lg:hidden" aria-label="التنقل على الموبايل">
            <ul className="mx-auto max-w-7xl px-4 py-2">
              {links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={`block rounded-brand px-3 py-3 text-sm font-medium ${
                      isActive(link.href)
                        ? "bg-primary-700 text-white"
                        : "text-primary-100 hover:bg-primary-800"
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li className="px-3 py-3">
                <BrandSwitcher />
              </li>
            </ul>
          </nav>
        )}
      </div>
    </header>
  )
}
