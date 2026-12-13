"use client"

/**
 * مولّد كوبونات الخصم: إنشاء، تعديل، تفعيل/تعطيل، وتحديد الحد الأدنى
 * للطلب وعدد مرات الاستخدام. الكوبونات تُطبَّق مباشرة في السلة والدفع.
 */

import { useEffect, useMemo, useState } from "react"
import {
  deleteCoupon,
  listCouponsWithUsage,
  saveCoupon,
  toggleCouponActive,
  type CouponRule,
  type CouponType,
} from "@/lib/coupons/coupons"
import { formatEGP } from "@/lib/shipping/egypt"

type FormState = {
  code: string
  nameAr: string
  type: CouponType
  value: number
  minOrderAmount: string
  maxUses: string
  isActive: boolean
  expiresAt: string
}

const EMPTY_FORM: FormState = {
  code: "",
  nameAr: "",
  type: "percentage",
  value: 10,
  minOrderAmount: "",
  maxUses: "",
  isActive: true,
  expiresAt: "",
}

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<ReturnType<typeof listCouponsWithUsage>>([])
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [editingCode, setEditingCode] = useState<string | null>(null)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  const refresh = () => setCoupons(listCouponsWithUsage())

  useEffect(() => {
    refresh()
  }, [])

  const patch = (value: Partial<FormState>) =>
    setForm((current) => ({ ...current, ...value }))

  const startEdit = (coupon: CouponRule) => {
    setEditingCode(coupon.code)
    setForm({
      code: coupon.code,
      nameAr: coupon.nameAr,
      type: coupon.type,
      value: coupon.value,
      minOrderAmount: coupon.minOrderAmount === null ? "" : String(coupon.minOrderAmount),
      maxUses: coupon.maxUses === null ? "" : String(coupon.maxUses),
      isActive: coupon.isActive,
      expiresAt: coupon.expiresAt ? coupon.expiresAt.slice(0, 10) : "",
    })
  }

  const resetForm = () => {
    setEditingCode(null)
    setForm(EMPTY_FORM)
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const result = saveCoupon({
      code: form.code,
      nameAr: form.nameAr,
      type: form.type,
      value: Number(form.value),
      minOrderAmount: form.minOrderAmount === "" ? null : Number(form.minOrderAmount),
      maxUses: form.maxUses === "" ? null : Number(form.maxUses),
      isActive: form.isActive,
      expiresAt: form.expiresAt || null,
    })
    if (!result.success) {
      setMessage({ type: "error", text: result.error ?? "تعذّر حفظ الكوبون." })
      return
    }
    setMessage({
      type: "success",
      text: editingCode
        ? `تم تحديث الكوبون ${result.coupon?.code}.`
        : `تم إنشاء الكوبون ${result.coupon?.code} وهو جاهز للاستخدام.`,
    })
    resetForm()
    refresh()
  }

  const handleToggle = (coupon: CouponRule) => {
    const result = toggleCouponActive(coupon.code)
    if (!result.success) {
      setMessage({ type: "error", text: result.error ?? "تعذّر تعديل الكوبون." })
      return
    }
    setMessage({
      type: "success",
      text: `تم ${result.coupon?.isActive ? "تفعيل" : "تعطيل"} الكوبون ${coupon.code}.`,
    })
    refresh()
  }

  const handleDelete = (coupon: CouponRule) => {
    if (!window.confirm(`حذف الكوبون ${coupon.code}؟`)) return
    const result = deleteCoupon(coupon.code)
    if (!result.success) {
      setMessage({ type: "error", text: result.error ?? "تعذّر حذف الكوبون." })
      return
    }
    if (editingCode === coupon.code) resetForm()
    setMessage({ type: "success", text: `تم حذف الكوبون ${coupon.code}.` })
    refresh()
  }

  const stats = useMemo(
    () => ({
      total: coupons.length,
      active: coupons.filter((coupon) => coupon.isActive).length,
      usage: coupons.reduce((sum, coupon) => sum + coupon.usage, 0),
    }),
    [coupons],
  )

  return (
    <main className="arabic">
      <div className="mx-auto max-w-7xl px-4 py-8">
        <header className="mb-6">
          <h1 className="text-2xl font-bold text-primary-950">مولّد كوبونات الخصم</h1>
          <p className="mt-1 text-sm text-gray-600">
            أنشئي أكواد خصم بنسبة مئوية أو مبلغ ثابت، وحدّدي الحد الأدنى للطلب وعدد
            مرات الاستخدام. التعديل يظهر مباشرة في السلة والدفع.
          </p>
        </header>

        {message ? (
          <div
            className={`mb-5 rounded-brand border px-4 py-3 text-sm ${
              message.type === "success"
                ? "border-green-200 bg-green-50 text-green-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
            role="status"
          >
            {message.text}
          </div>
        ) : null}

        <section className="mb-5 grid grid-cols-3 gap-3">
          <div className="card">
            <div className="text-xs text-gray-500">إجمالي الكوبونات</div>
            <div className="mt-1 text-xl font-bold text-primary-950">{stats.total}</div>
          </div>
          <div className="card">
            <div className="text-xs text-gray-500">الفعالة</div>
            <div className="mt-1 text-xl font-bold text-green-700">{stats.active}</div>
          </div>
          <div className="card">
            <div className="text-xs text-gray-500">مرات الاستخدام</div>
            <div className="mt-1 text-xl font-bold text-primary-950">{stats.usage}</div>
          </div>
        </section>

        <section className="card mb-6">
          <h2 className="mb-3 font-bold text-primary-950">
            {editingCode ? `تعديل الكوبون ${editingCode}` : "إنشاء كوبون جديد"}
          </h2>
          <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-3">
            <label className="block text-sm">
              <span className="mb-1 block text-xs font-medium text-gray-600">كود الكوبون *</span>
              <input
                value={form.code}
                onChange={(event) => patch({ code: event.target.value.toUpperCase() })}
                className="input-field numeric"
                dir="ltr"
                placeholder="WELCOME10"
                required
                disabled={Boolean(editingCode)}
              />
              <span className="mt-1 block text-[11px] text-gray-500">حروف إنجليزية وأرقام و - _ فقط.</span>
            </label>

            <label className="block text-sm">
              <span className="mb-1 block text-xs font-medium text-gray-600">اسم الكوبون (اختياري)</span>
              <input
                value={form.nameAr}
                onChange={(event) => patch({ nameAr: event.target.value })}
                className="input-field"
                placeholder="كوبون ترحيبي"
              />
            </label>

            <label className="block text-sm">
              <span className="mb-1 block text-xs font-medium text-gray-600">النوع</span>
              <select
                value={form.type}
                onChange={(event) => patch({ type: event.target.value as CouponType })}
                className="input-field"
              >
                <option value="percentage">نسبة مئوية %</option>
                <option value="fixed">مبلغ ثابت (ج)</option>
              </select>
            </label>

            <label className="block text-sm">
              <span className="mb-1 block text-xs font-medium text-gray-600">
                القيمة ({form.type === "percentage" ? "%" : "ج"}) *
              </span>
              <input
                type="number"
                min={1}
                max={form.type === "percentage" ? 100 : undefined}
                value={form.value}
                onChange={(event) => patch({ value: Number(event.target.value) })}
                className="input-field"
                required
              />
            </label>

            <label className="block text-sm">
              <span className="mb-1 block text-xs font-medium text-gray-600">الحد الأدنى للطلب (ج)</span>
              <input
                type="number"
                min={0}
                value={form.minOrderAmount}
                onChange={(event) => patch({ minOrderAmount: event.target.value })}
                className="input-field"
                placeholder="بدون حد"
              />
            </label>

            <label className="block text-sm">
              <span className="mb-1 block text-xs font-medium text-gray-600">أقصى عدد استخدامات</span>
              <input
                type="number"
                min={1}
                value={form.maxUses}
                onChange={(event) => patch({ maxUses: event.target.value })}
                className="input-field"
                placeholder="بلا حد"
              />
            </label>

            <label className="block text-sm">
              <span className="mb-1 block text-xs font-medium text-gray-600">تاريخ الانتهاء (اختياري)</span>
              <input
                type="date"
                value={form.expiresAt}
                onChange={(event) => patch({ expiresAt: event.target.value })}
                className="input-field numeric"
                dir="ltr"
              />
            </label>

            <label className="flex items-center gap-2 pt-6 text-sm">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) => patch({ isActive: event.target.checked })}
                className="h-4 w-4"
              />
              فعال فور الحفظ
            </label>

            <div className="flex items-end gap-2">
              <button type="submit" className="btn-primary flex-1">
                {editingCode ? "حفظ التعديل" : "إنشاء الكوبون"}
              </button>
              {editingCode ? (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-brand border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50"
                >
                  إلغاء
                </button>
              ) : null}
            </div>
          </form>
        </section>

        <section className="overflow-hidden rounded-brand border border-primary-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
            <h2 className="font-bold text-primary-950">الكوبونات الحالية</h2>
            <span className="text-xs text-gray-500">{coupons.length} كوبون</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-primary-100 bg-primary-50/60 text-right text-xs text-primary-900">
                  <th className="px-3 py-3">الكود</th>
                  <th className="px-3 py-3">الخصم</th>
                  <th className="px-3 py-3">الحد الأدنى</th>
                  <th className="px-3 py-3">الاستخدام</th>
                  <th className="px-3 py-3">الحالة</th>
                  <th className="px-3 py-3">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((coupon) => (
                  <tr key={coupon.code} className="border-b border-gray-100 align-top">
                    <td className="px-3 py-3">
                      <div className="numeric font-bold text-primary-900" dir="ltr">{coupon.code}</div>
                      <div className="text-[11px] text-gray-500">{coupon.nameAr}</div>
                      {coupon.isDefault ? (
                        <span className="mt-1 inline-block rounded-full bg-gray-100 px-2 py-0.5 text-[10px] text-gray-600">
                          افتراضي
                        </span>
                      ) : null}
                      {coupon.expiresAt ? (
                        <div className="mt-1 text-[10px] text-amber-700">ينتهي: {coupon.expiresAt.slice(0, 10)}</div>
                      ) : null}
                    </td>
                    <td className="px-3 py-3 font-bold text-primary-950">
                      {coupon.type === "percentage" ? `${coupon.value}%` : formatEGP(coupon.value)}
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-600">
                      {coupon.minOrderAmount === null ? "بدون حد" : formatEGP(coupon.minOrderAmount)}
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-600">
                      {coupon.usage}
                      {coupon.maxUses !== null ? ` / ${coupon.maxUses}` : " / بلا حد"}
                    </td>
                    <td className="px-3 py-3">
                      {coupon.isActive ? (
                        <span className="rounded-full border border-green-200 bg-green-100 px-2 py-0.5 text-[11px] font-bold text-green-800">
                          فعال
                        </span>
                      ) : (
                        <span className="rounded-full border border-gray-200 bg-gray-100 px-2 py-0.5 text-[11px] font-bold text-gray-600">
                          معطّل
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEdit(coupon)}
                          className="rounded-brand border border-primary-200 bg-primary-50 px-2 py-1 text-[11px] font-medium text-primary-800 hover:bg-primary-100"
                        >
                          تعديل
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggle(coupon)}
                          className="rounded-brand border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800 hover:bg-amber-100"
                        >
                          {coupon.isActive ? "تعطيل" : "تفعيل"}
                        </button>
                        {!coupon.isDefault ? (
                          <button
                            type="button"
                            onClick={() => handleDelete(coupon)}
                            className="rounded-brand border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100"
                          >
                            حذف/إرجاع
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <p className="mt-4 text-xs leading-6 text-gray-500">
          الكوبونات الافتراضية يمكن تعطيلها أو تعديلها لكن لا تُحذف نهائياً. عدد
          الاستخدامات يُحسب عند تأكيد الطلبات من المتجر.
        </p>
      </div>
    </main>
  )
}
