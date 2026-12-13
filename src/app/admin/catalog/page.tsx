"use client"

/**
 * مسار الكتالوج القديم — أُعيد توجيهه إلى قسمي المنتجات والباكدجات المستقلين.
 */

import Link from "next/link"
import { useEffect } from "react"
import { useRouter } from "next/navigation"

export default function AdminCatalogRedirectPage() {
  const router = useRouter()

  useEffect(() => {
    router.replace("/admin/products/")
  }, [router])

  return (
    <main className="arabic mx-auto max-w-xl px-4 py-16 text-center">
      <p className="text-sm text-gray-600">جارٍ تحويلك إلى إدارة المنتجات…</p>
      <div className="mt-4 flex justify-center gap-2">
        <Link href="/admin/products/" className="btn-primary">
          إدارة المنتجات
        </Link>
        <Link
          href="/admin/packages/"
          className="rounded-brand border border-primary-200 px-4 py-2 text-sm font-medium text-primary-800 hover:bg-primary-50"
        >
          إدارة الباكدجات
        </Link>
      </div>
    </main>
  )
}
