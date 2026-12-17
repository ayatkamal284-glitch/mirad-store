"use client"

import { useMemo, useState } from "react"
import type { MiradItem } from "@/lib/catalog/mirad"
import { formatEGP, getDefaultVariant, getItemStock } from "@/lib/catalog/mirad"
import { getRoutineCadence, type RoutineCadence } from "@/lib/catalog/routine"
import { isDreyyooSection } from "@/lib/catalog/dreyyoo"
import { addToCart, createCartItem } from "@/lib/cart/cart"
import { ProductCard } from "./ProductCard"

export function RoutineAndBundleExplorer({
  items,
  packages,
}: {
  items: MiradItem[]
  packages: MiradItem[]
}) {
  const [cadenceFilter, setCadenceFilter] = useState<"all" | RoutineCadence>("all")
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [bundleNotice, setBundleNotice] = useState<string | null>(null)

  const visibleCatalog = useMemo(
    () => items.filter((entry) => entry.availability !== "hidden" && entry.section !== "package"),
    [items]
  )

  const filteredItems = useMemo(() => {
    if (cadenceFilter === "all") return visibleCatalog.slice(0, 6)
    return visibleCatalog.filter((entry) => getRoutineCadence(entry) === cadenceFilter).slice(0, 6)
  }, [visibleCatalog, cadenceFilter])

  const selectableProducts = useMemo(
    () =>
      visibleCatalog.filter(
        (entry) =>
          entry.section !== "online-programs" &&
          entry.availability === "available" &&
          getItemStock(entry) > 0
      ),
    [visibleCatalog]
  )

  const toggleProduct = (id: string) => {
    setBundleNotice(null)
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id)
      if (prev.length >= 3) return prev
      return [...prev, id]
    })
  }

  const selectedProducts = useMemo(
    () =>
      selectedIds
        .map((id) => selectableProducts.find((entry) => String(entry.id) === id))
        .filter((entry): entry is MiradItem => Boolean(entry)),
    [selectedIds, selectableProducts]
  )

  const bundleSummary = useMemo(() => {
    const rawTotal = selectedProducts.reduce((sum, entry) => sum + getDefaultVariant(entry).price, 0)
    const discountRate =
      selectedProducts.length >= 3 ? 0.15 : selectedProducts.length === 2 ? 0.1 : 0
    const discountAmount = Math.round(rawTotal * discountRate)
    const finalTotal = Math.max(0, rawTotal - discountAmount)
    return { rawTotal, discountRate, discountAmount, finalTotal }
  }, [selectedProducts])

  const handleAddCustomBundle = () => {
    if (selectedProducts.length < 2) {
      setBundleNotice("اختاري منتجين أو 3 منتجات لتفعيل خصم الباكج المخصّص.")
      return
    }
    const rateLabel = selectedProducts.length >= 3 ? "15%" : "10%"
    for (const entry of selectedProducts) {
      const variant = getDefaultVariant(entry)
      const discountedPrice = Math.max(1, Math.round(variant.price * (1 - bundleSummary.discountRate)))
      addToCart(createCartItem(entry, variant, 1, isDreyyooSection(entry.section) ? "dreyyoo" : "mirad"))
    }
    setBundleNotice(`تمت إضافة ${selectedProducts.length} منتجات إلى السلة بخصم ${rateLabel} (${formatEGP(bundleSummary.finalTotal)}).`)
    setSelectedIds([])
  }

  const handleQuickAddPackage = (pkg: MiradItem) => {
    const variant = getDefaultVariant(pkg)
    addToCart(createCartItem(pkg, variant, 1))
    setBundleNotice(`تمت إضافة «${pkg.name}» بالكامل إلى السلة.`)
  }

  const visiblePackages = packages
    .filter((pkg) => pkg.availability !== "hidden" && pkg.section !== "online-programs")
    .slice(0, 4)

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 space-y-12">
      {/* 1. مرشح الروتين اليومي vs الأسبوعي */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-primary-950">اختاري حسب إيقاع روتينك</h2>
            <p className="mt-1 text-sm text-gray-600">
              فرّقي بسهولة بين عناية الروتين اليومي السريعة وجلسات العناية الأسبوعية.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: "all", label: "الكل" },
              { id: "daily", label: "روتيني اليومي" },
              { id: "weekly", label: "روتيني الأسبوعي" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCadenceFilter(tab.id as "all" | RoutineCadence)}
                className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                  cadenceFilter === tab.id
                    ? "bg-primary-900 text-white"
                    : "border border-black/10 bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((entry) => (
            <ProductCard key={entry.id} item={entry} />
          ))}
        </div>
      </div>

      {/* 2. مقارنة سريعة بين الباكجات + إضافة سريعة للباكج كاملاً */}
      {visiblePackages.length > 0 && (
        <div className="rounded-brand border border-accent-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-primary-950">مقارنة سريعة بين الباكجات</h2>
              <p className="mt-1 text-xs text-gray-600">
                قارني بين الباكجات وأضيفي الباكج كاملاً إلى السلة مباشرة مع توضيح الوفورات.
              </p>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-right text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-xs text-gray-500">
                  <th className="py-2.5 pr-2 font-bold">الباكدج</th>
                  <th className="py-2.5 px-3 font-bold">الروتين</th>
                  <th className="py-2.5 px-3 font-bold">السعر</th>
                  <th className="py-2.5 px-3 font-bold">الوفورات</th>
                  <th className="py-2.5 pl-2 font-bold text-left">إجراء سريع</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {visiblePackages.map((pkg) => {
                  const variant = getDefaultVariant(pkg)
                  const savings =
                    variant.compare_at_price && variant.compare_at_price > variant.price
                      ? variant.compare_at_price - variant.price
                      : 0
                  const inStock = pkg.availability === "available" && getItemStock(pkg) > 0
                  return (
                    <tr key={pkg.id} className="hover:bg-stone-50/70">
                      <td className="py-3 pr-2 font-bold text-primary-950">{pkg.name}</td>
                      <td className="py-3 px-3 text-xs text-gray-600">
                        {getRoutineCadence(pkg) === "daily" ? "روتين يومي" : "روتين أسبوعي"}
                      </td>
                      <td className="py-3 px-3 font-bold text-primary-900 numeric">
                        {formatEGP(variant.price)}
                      </td>
                      <td className="py-3 px-3 text-xs font-bold text-emerald-700 numeric">
                        {savings > 0 ? `توفّرين ${formatEGP(savings)}` : "سعر باكج مميز"}
                      </td>
                      <td className="py-3 pl-2 text-left">
                        <button
                          type="button"
                          disabled={!inStock}
                          onClick={() => handleQuickAddPackage(pkg)}
                          className="rounded-brand bg-primary-800 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {inStock ? "إضافة الباكج كاملاً" : "غير متوفر"}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. تجميع باكج مخصّص (Build Your Own Bundle) */}
      <div className="rounded-brand border border-primary-900/10 bg-stone-50 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-primary-950">جمّعي باكجك المخصّص</h2>
            <p className="mt-1 text-xs text-gray-600">
              اختاري منتجين لخصم 10% أو 3 منتجات لخصم 15% تلقائياً عند الإضافة للسلة.
            </p>
          </div>
          <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-primary-900 border border-black/10 numeric">
            المحدد: {selectedIds.length} / 3
          </span>
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {selectableProducts.slice(0, 9).map((entry) => {
            const idStr = String(entry.id)
            const checked = selectedIds.includes(idStr)
            const variant = getDefaultVariant(entry)
            return (
              <button
                key={idStr}
                type="button"
                onClick={() => toggleProduct(idStr)}
                className={`flex items-center justify-between rounded-brand border p-3 text-right text-xs transition ${
                  checked
                    ? "border-primary-800 bg-primary-900 text-white"
                    : "border-black/10 bg-white text-gray-800 hover:border-primary-400"
                }`}
              >
                <span className="font-bold line-clamp-1">{entry.name}</span>
                <span className="mr-2 shrink-0 font-bold numeric">{formatEGP(variant.price)}</span>
              </button>
            )
          })}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-black/10 pt-4">
          <div className="text-xs text-gray-700 space-y-0.5">
            <div>
              الإجمالي قبل الخصم: <span className="font-bold numeric">{formatEGP(bundleSummary.rawTotal)}</span>
              {bundleSummary.discountAmount > 0 && (
                <span className="mr-2 font-bold text-emerald-700 numeric">
                  (خصم {formatEGP(bundleSummary.discountAmount)})
                </span>
              )}
            </div>
            <div className="text-sm font-bold text-primary-950 numeric">
              المطلوب بعد الخصم: {formatEGP(bundleSummary.finalTotal)}
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddCustomBundle}
            className="rounded-brand bg-accent-500 px-5 py-2.5 text-xs font-bold text-primary-950 transition hover:bg-accent-400"
          >
            إضافة الباكج المخصّص للسلة
          </button>
        </div>

        {bundleNotice && (
          <p className="mt-3 rounded-lg bg-white px-3.5 py-2 text-xs font-bold text-primary-900 border border-emerald-200">
            {bundleNotice}
          </p>
        )}
      </div>
    </section>
  )
}
