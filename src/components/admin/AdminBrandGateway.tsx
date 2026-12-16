"use client"

/**
 * بوابة اختيار البراند داخل لوحة التحكم بعد تسجيل الدخول:
 * تحجب صفحات الإدارة حتى تختار المشرفة مِيرَاد أو DrEyYoO، ثم يظهر زر
 * «البوابة» في الشريط لإعادة فتحها عند الرغبة في التبديل.
 * الدخول نفسه (البريد وكلمة المرور) لا يتغيّر.
 */

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { BRAND_IDS, BRANDS, saveActiveBrand, type BrandId } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"
import { logoutUser } from "@/lib/auth/auth"
import {
  ADMIN_GATEWAY_EVENT,
  confirmAdminGateway,
  isAdminGatewayConfirmed,
} from "@/lib/admin/gateway"

export function AdminBrandGateway() {
  const { brand, ready } = useActiveBrand()
  const [confirmed, setConfirmed] = useState<boolean | null>(null)
  const router = useRouter()

  useEffect(() => {
    const sync = () => setConfirmed(isAdminGatewayConfirmed())
    sync()
    window.addEventListener(ADMIN_GATEWAY_EVENT, sync)
    return () => window.removeEventListener(ADMIN_GATEWAY_EVENT, sync)
  }, [])

  const open = ready && confirmed === false

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previous
    }
  }, [open])

  if (!open) return null

  const choose = (id: BrandId) => {
    saveActiveBrand(id)
    confirmAdminGateway()
    setConfirmed(true)
  }

  return (
    <div
      className="fixed inset-0 z-[90] overflow-y-auto bg-primary-950/95 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="بوابة اختيار البراند"
    >
      <div className="mx-auto my-8 w-full max-w-2xl rounded-brand bg-white p-6 shadow-2xl sm:p-8">
        <p className="text-center text-xs font-bold text-accent-700">لوحة التحكم</p>
        <h1 className="mt-2 text-center text-2xl font-bold text-primary-950">
          اختاري البراند للدخول
        </h1>
        <p className="mx-auto mt-2 max-w-xl text-center text-sm leading-7 text-gray-600">
          كل صفحة إدارة تعرض بيانات البراند المختار فقط، ولكل براند كاشه وسجل
          تعديلاته المستقل. يمكنك الرجوع لهذه البوابة في أي وقت من زر «البوابة».
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {BRAND_IDS.map((id) => {
            const info = BRANDS[id]
            const isActive = (brand ?? "mirad") === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => choose(id)}
                aria-pressed={isActive}
                className={`group flex h-full flex-col items-center rounded-brand border-2 bg-white p-5 text-center transition-colors hover:border-primary-300 ${
                  isActive ? "border-primary-300" : "border-gray-100"
                }`}
              >
                <img
                  src={info.logoUrl}
                  alt={`شعار ${info.nameAr}`}
                  className={`h-16 w-16 rounded-full border border-black/5 ${
                    id === "dreyyoo" ? "bg-white object-contain p-1" : "object-cover"
                  }`}
                />
                <span className="mt-3 block text-lg font-bold text-primary-950">
                  {info.nameAr}
                </span>
                <span className="mt-1 block text-xs font-medium text-primary-600">
                  {info.tagline}
                </span>
                <span className="mt-4 inline-block rounded-brand bg-primary-800 px-4 py-1.5 text-xs font-bold text-white group-hover:bg-primary-700">
                  {isActive ? "دخول هذا البراند" : "اختيار هذا البراند"}
                </span>
              </button>
            )
          })}
        </div>

        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => {
              logoutUser()
              router.replace("/admin/login/")
            }}
            className="text-xs font-medium text-gray-500 hover:text-primary-800"
          >
            تسجيل الخروج
          </button>
        </div>
      </div>
    </div>
  )
}
