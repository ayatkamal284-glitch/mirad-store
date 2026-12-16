"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import {
  getCurrentUser,
  hasPermission,
  logoutUser,
  permissionForAdminPath,
  type Permission,
  type SessionUser,
} from "@/lib/auth/auth"
import { AdminDataSync } from "@/components/admin/AdminDataSync"
import { AdminBrandBar } from "@/components/admin/AdminBrandBar"
import { AdminBrandGateway } from "@/components/admin/AdminBrandGateway"
import { resetAdminGateway } from "@/lib/admin/gateway"
import { BRANDS } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"
import { StoreDataSync } from "@/components/storefront/StoreDataSync"

type NavItem = {
  href: string
  label: string
  permission: Permission
  exact?: boolean
}

const NAV_ITEMS: NavItem[] = [
  { href: "/admin/", label: "لوحة التحكم", permission: "view_dashboard", exact: true },
  { href: "/admin/orders/", label: "الطلبات", permission: "view_orders" },
  { href: "/admin/customers/", label: "العملاء", permission: "view_customers" },
  { href: "/admin/followups/", label: "متابعة 4 أسابيع", permission: "view_customers" },
  { href: "/admin/products/", label: "المنتجات", permission: "manage_catalog" },
  { href: "/admin/packages/", label: "الباكدجات", permission: "manage_catalog" },
  { href: "/admin/coupons/", label: "الكوبونات", permission: "manage_coupons" },
  { href: "/admin/reviews/", label: "المراجعات", permission: "manage_reviews" },
  { href: "/admin/marketing/", label: "التسويق", permission: "manage_marketing" },
  { href: "/admin/live-editor/", label: "المحرر الحي", permission: "manage_live_editor" },
  { href: "/admin/media/", label: "مكتبة الوسائط", permission: "manage_live_editor" },
  { href: "/admin/audit/", label: "سجل التعديلات", permission: "view_dashboard" },
  { href: "/admin/data/", label: "تصدير واستيراد", permission: "view_dashboard" },
  { href: "/admin/settings/", label: "الإعدادات", permission: "financial_settings" },
  { href: "/admin/admins/", label: "المشرفات", permission: "manage_admins" },
]

const ROLE_LABELS: Record<string, string> = {
  super_admin: "مديرة عامة",
  moderator: "مشرفة",
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const isLoginPage = Boolean(pathname?.startsWith("/admin/login"))
  const [user, setUser] = useState<SessionUser | null>(null)
  const [ready, setReady] = useState(false)
  const { brand } = useActiveBrand()
  const activeBrand = brand ?? "mirad"
  const brandInfo = BRANDS[activeBrand]

  useEffect(() => {
    const current = getCurrentUser()

    if (!current) {
      if (!isLoginPage) {
        router.replace("/admin/login/")
      }
      setUser(null)
      setReady(true)
      return
    }

    if (isLoginPage) {
      router.replace("/admin/")
      return
    }

    setUser(current)
    setReady(true)
  }, [pathname, isLoginPage, router])

  const handleLogout = () => {
    logoutUser()
    resetAdminGateway()
    setUser(null)
    router.replace("/admin/login/")
  }

  // صفحة الدخول لا تستخدم الهيكل الإداري
  if (isLoginPage) {
    return <>{children}</>
  }

  if (!ready || !user) {
    return (
      <main className="arabic flex min-h-screen items-center justify-center bg-surface px-4">
        <div className="text-center">
          <span className="mx-auto mb-4 block h-10 w-10 animate-spin rounded-full border-4 border-primary-200 border-t-primary-700" />
          <p className="text-sm text-gray-600">جارٍ التحقق من الجلسة…</p>
        </div>
      </main>
    )
  }

  const requiredPermission = permissionForAdminPath(pathname ?? "/admin")
  const allowed = !requiredPermission || hasPermission(user, requiredPermission)
  const visibleNav = NAV_ITEMS.filter((item) => hasPermission(user, item.permission))

  const isActive = (item: NavItem) => {
    const path = pathname ?? ""
    if (item.exact) return path === "/admin" || path === "/admin/"
    return path.startsWith(item.href.replace(/\/$/, ""))
  }

  return (
    <div className="arabic min-h-screen bg-surface">
      <StoreDataSync />
      <AdminDataSync />
      <header className="sticky top-0 z-40 border-b border-primary-800 bg-primary-900 text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:py-4">
          <Link href="/admin/" className="flex items-center gap-3" aria-label={`لوحة تحكم ${brandInfo.nameAr}`}>
            <img
              src={brandInfo.logoUrl}
              alt={`شعار ${brandInfo.nameAr}`}
              className={`h-10 w-10 rounded-full border-2 border-accent-400 ${
                activeBrand === "dreyyoo" ? "bg-white object-contain p-0.5" : "object-cover"
              }`}
            />
            <span className="leading-tight">
              <span className="block text-lg font-bold">لوحة تحكم {brandInfo.nameAr}</span>
              <span className="block text-[11px] text-primary-100">إدارة المتجر والطلبات</span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <div className="text-left">
              <div className="text-sm font-bold">{user.full_name_ar}</div>
              <div className="text-[11px] text-primary-100">
                {ROLE_LABELS[user.role] ?? user.role}
                <span className="mx-1 hidden sm:inline">•</span>
                <span className="numeric hidden sm:inline" dir="ltr">{user.email}</span>
              </div>
            </div>
            <Link
              href="/"
              className="rounded-brand border border-primary-600 px-3 py-2 text-xs font-medium text-primary-100 transition-colors hover:bg-primary-800 hover:text-white"
            >
              المتجر
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-brand bg-accent-500 px-3 py-2 text-xs font-bold text-primary-950 transition-colors hover:bg-accent-400"
            >
              تسجيل الخروج
            </button>
          </div>
        </div>

        <nav className="border-t border-primary-800 bg-primary-950/50" aria-label="تنقل لوحة التحكم">
          <div className="mx-auto flex max-w-7xl snap-x gap-1.5 overflow-x-auto px-3 py-2.5">
            {visibleNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item) ? "page" : undefined}
                className={`snap-start whitespace-nowrap rounded-brand px-3 py-2 text-[13px] font-medium transition-colors sm:text-sm ${
                  isActive(item)
                    ? "bg-accent-500 text-primary-950 shadow-sm"
                    : "text-primary-100 hover:bg-primary-800 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      </header>

      <AdminBrandBar />
      <AdminBrandGateway />

      {allowed ? (
        children
      ) : (
        <main className="mx-auto max-w-2xl px-4 py-16">
          <div className="card text-center">
            <h1 className="mb-2 text-2xl font-bold text-red-700">وصول غير مصرّح</h1>
            <p className="mb-4 text-sm text-gray-600">
              لا تملك صلاحية الوصول إلى هذا القسم. حساب المشرفة مخصّص لمتابعة الطلبات
              والعملاء فقط، دون الإعدادات المالية أو التعديلات الجذرية أو إدارة المشرفات.
            </p>
            <Link href="/admin/orders/" className="btn-primary">
              العودة إلى الطلبات
            </Link>
          </div>
        </main>
      )}
    </div>
  )
}
