"use client"

/**
 * تصدير واستيراد بيانات البراند النشط فقط:
 * - تصدير CSV بترميز UTF-8 مع BOM (متوافق مع Excel) للطلبات والعميلات والمنتجات.
 * - استيراد كتالوج JSON مع تحقق من الصحة، معرّفات جديدة، وحفظ عبر طبقة البراند
 *   النشط (التي تُبطل كاشه فقط).
 * لا يقرأ أو يكتب أي بيانات للبراند الآخر.
 */

import { useState } from "react"
import { BRANDS } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"
import { readCustomers, readOrders } from "@/lib/checkout/orders"
import { getEffectiveItems, nextCatalogId, saveCatalogItem } from "@/lib/catalog/store"
import type { MiradItem } from "@/lib/catalog/mirad"

function toCsv(rows: Array<Array<string | number>>): string {
  const body = rows
    .map((row) => row.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\r\n")
  // BOM حتى تفتح Excel العربية بشكل صحيح.
  return `\uFEFF${body}`
}

function downloadCsv(name: string, rows: Array<Array<string | number>>) {
  const blob = new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = name
  anchor.click()
  URL.revokeObjectURL(url)
}

export default function AdminDataPage() {
  const { brand } = useActiveBrand()
  const activeBrand = brand ?? "mirad"
  const brandName = BRANDS[activeBrand].nameAr
  const stamp = new Date().toISOString().slice(0, 10)
  const [message, setMessage] = useState<string | null>(null)

  const exportOrders = () => {
    const orders = readOrders().filter((order) => order.brand_id === activeBrand)
    downloadCsv(`orders-${activeBrand}-${stamp}.csv`, [
      ["رقم الطلب", "العميلة", "الهاتف", "المحافظة", "الحالة", "حالة الدفع", "الإجمالي", "التاريخ"],
      ...orders.map((order) => [
        order.order_number,
        order.customer_name_ar,
        order.customer_phone,
        order.province,
        order.status,
        order.payment_status,
        order.total_amount,
        order.created_at,
      ]),
    ])
  }

  const exportCustomers = () => {
    const customers = readCustomers().filter(
      (customer) => !customer.brand_id || customer.brand_id === activeBrand,
    )
    downloadCsv(`customers-${activeBrand}-${stamp}.csv`, [
      ["الاسم", "الهاتف", "البريد", "المحافظة", "عدد الطلبات", "إجمالي الإنفاق", "آخر طلب"],
      ...customers.map((customer) => [
        customer.name,
        customer.phone,
        customer.email,
        customer.province,
        customer.orders_count,
        customer.total_spent,
        customer.last_order_at,
      ]),
    ])
  }

  const exportProducts = () => {
    const items = getEffectiveItems()
    downloadCsv(`products-${activeBrand}-${stamp}.csv`, [
      ["المعرف", "الاسم", "النوع", "القسم", "السعر", "المخزون", "التوفر", "مميز"],
      ...items.map((item) => [
        item.id,
        item.name,
        item.type,
        item.section,
        item.variants[0]?.price ?? 0,
        item.variants.reduce((sum, variant) => sum + variant.stock_quantity, 0),
        item.availability,
        item.is_featured ? "نعم" : "لا",
      ]),
    ])
  }

  const handleImport = async (file: File | undefined) => {
    if (!file) return
    setMessage(null)
    try {
      const parsed = JSON.parse(await file.text())
      if (!Array.isArray(parsed)) throw new Error("الملف يجب أن يحتوي مصفوفة أصناف JSON.")
      const valid: MiradItem[] = []
      const errors: string[] = []
      parsed.forEach((raw: Partial<MiradItem>, index: number) => {
        if (!raw || typeof raw !== "object" || typeof raw.name !== "string" || !raw.name.trim()) {
          errors.push(`العنصر ${index + 1}: الاسم مطلوب`)
          return
        }
        if (
          !Array.isArray(raw.variants) ||
          raw.variants.length === 0 ||
          !(Number(raw.variants[0]?.price) > 0)
        ) {
          errors.push(`العنصر ${index + 1}: خيار بسعر موجب مطلوب`)
          return
        }
        const id = nextCatalogId()
        valid.push({
          ...(raw as MiradItem),
          id,
          slug: `${raw.slug ?? "item"}-import-${id}`,
          variants: raw.variants.map((variant, variantIndex) => ({
            ...variant,
            id: `${variant.id ?? "v"}-${id}-${variantIndex}`,
            sku: `${variant.sku ?? "IMP"}-${id}-${variantIndex}`,
          })),
        })
      })
      for (const item of valid) saveCatalogItem(item)
      setMessage(
        `تم استيراد ${valid.length} صنفاً إلى ${brandName}.${
          errors.length ? ` تم تجاهل ${errors.length}: ${errors.slice(0, 3).join(" | ")}` : ""
        }`,
      )
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "ملف غير صالح.")
    }
  }

  return (
    <main className="arabic">
      <div className="mx-auto max-w-4xl px-4 py-8">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold text-primary-950">تصدير واستيراد البيانات</h1>
            <p className="mt-1 text-sm text-gray-600">
              للبراند النشط فقط. الملفات المصدّرة CSV بترميز UTF-8 مع BOM، والاستيراد JSON
              للكتالوج.
            </p>
          </div>
          <span className="rounded-full bg-primary-100 px-3 py-1 text-xs font-bold text-primary-800">
            البراند: {brandName}
          </span>
        </header>

        <section className="card mb-5">
          <h2 className="font-bold text-primary-950">تصدير</h2>
          <p className="mt-1 text-xs text-gray-500">
            تُصدَّر بيانات {brandName} فقط من هذا المتصفح.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={exportOrders} className="btn-primary px-4 py-2 text-xs">
              تصدير الطلبات CSV
            </button>
            <button type="button" onClick={exportCustomers} className="btn-primary px-4 py-2 text-xs">
              تصدير العميلات CSV
            </button>
            <button type="button" onClick={exportProducts} className="btn-primary px-4 py-2 text-xs">
              تصدير المنتجات CSV
            </button>
          </div>
        </section>

        <section className="card">
          <h2 className="font-bold text-primary-950">استيراد كتالوج</h2>
          <p className="mt-1 text-xs leading-6 text-gray-500">
            ملف JSON يحتوي مصفوفة أصناف (كل صنف باسم وخيارات بسعر موجب). تُنشأ معرّفات
            جديدة داخل {brandName} فقط ويُبطل كاشه عند الحفظ.
          </p>
          <input
            type="file"
            accept=".json,application/json"
            onChange={(event) => void handleImport(event.target.files?.[0])}
            className="mt-3 block text-xs"
          />
          {message ? (
            <p className="mt-3 rounded-brand bg-primary-50 px-3 py-2 text-xs font-bold leading-6 text-primary-800" role="status">
              {message}
            </p>
          ) : null}
        </section>
      </div>
    </main>
  )
}
