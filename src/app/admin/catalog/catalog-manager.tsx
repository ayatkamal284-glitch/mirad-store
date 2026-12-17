"use client"

/**
 * إدارة المنتجات والباكدجات — مكوّن مشترك بين قسمين مستقلين:
 * `/admin/products/` للمنتجات الفردية و`/admin/packages/` للباكدجات.
 *
 * التعديلات تُحفظ فوراً في التخزين المحلي وتنعكس على واجهة المتجر،
 * مع دعم الصور عبر رابط (محلي أو خارجي) وإمكانية استبدالها لاحقاً.
 */

import { useMemo, useState } from "react"
import Link from "next/link"
import { uploadImage } from "@/lib/api/client"
import { isDreyyooSection } from "@/lib/catalog/dreyyoo"
import { packagePricingHealth } from "@/lib/admin/package-health"
import { BRANDS, getActiveBrand } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"
import { safeImageUrl } from "@/lib/security/urls"
import {
  AVAILABILITY_META,
  SECTION_LABELS,
  arrayToLines,
  commaToArray,
  createEmptyItem,
  deleteCatalogItem,
  duplicateCatalogItem,
  getItemHref,
  hasCatalogCustomizations,
  itemStock,
  linesToArray,
  resetCatalogItem,
  saveCatalogItem,
  setCatalogAvailability,
  toggleCatalogFeatured,
  useEffectiveCatalog,
} from "@/lib/catalog/store"
import {
  formatEGP,
  type ItemAvailability,
  type MiradItem,
  type MiradSection,
  type MiradVariant,
} from "@/lib/catalog/mirad"

type Props = {
  kind: "product" | "package"
}

const KIND_LABELS = {
  product: {
    title: "إدارة المنتجات",
    subtitle: "المنتجات الفردية: الأسعار، الأوزان، المكونات، الاستخدام، الصور، والتوفر.",
    add: "إضافة منتج جديد",
    empty: "لا توجد منتجات بعد.",
  },
  package: {
    title: "إدارة الباكدجات",
    subtitle: "الباكدجات والمجموعات: الأسعار، المحتويات، الصور، والتوفر.",
    add: "إضافة باكدج جديد",
    empty: "لا توجد باكدجات بعد.",
  },
} as const

export function CatalogManager({ kind }: Props) {
  const { products, packages, ready } = useEffectiveCatalog()
  const { brand } = useActiveBrand()
  const activeBrand = brand ?? "mirad"
  const sectionOptions = Object.entries(SECTION_LABELS).filter(([id]) =>
    activeBrand === "dreyyoo"
      ? isDreyyooSection(id)
      : id !== "package" && !isDreyyooSection(id),
  )
  const source = kind === "product" ? products : packages
  const labels = KIND_LABELS[kind]

  const [search, setSearch] = useState("")
  const [editing, setEditing] = useState<MiradItem | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(
    null,
  )

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return source
    return source.filter((item) =>
      [item.name, item.tagline, String(item.id), ...item.variants.map((v) => v.label)]
        .join(" ")
        .toLowerCase()
        .includes(term),
    )
  }, [source, search])

  const counts = useMemo(
    () => ({
      total: source.length,
      available: source.filter(
        (item) => item.availability === "available" && itemStock(item) > 0,
      ).length,
      out: source.filter((item) => item.availability === "out_of_stock").length,
      low: source.filter((item) => {
        const stock = itemStock(item)
        return stock > 0 && stock <= 10
      }).length,
      hidden: source.filter((item) => item.availability === "hidden").length,
      featured: source.filter((item) => item.is_featured).length,
    }),
    [source],
  )

  const startAdd = () => {
    setEditing(createEmptyItem(kind))
    setIsNew(true)
    setMessage(null)
  }

  const startEdit = (item: MiradItem) => {
    setEditing({ ...item, variants: item.variants.map((variant) => ({ ...variant })) })
    setIsNew(false)
    setMessage(null)
  }

  const handleDelete = (item: MiradItem) => {
    const confirmed = window.confirm(
      `هل تريدين حذف «${item.name}» من المتجر؟ ستختفي من الواجهة ويمكن إعادة العناصر الأساسية عبر إعادة التعيين.`,
    )
    if (!confirmed) return
    deleteCatalogItem(item.id)
    if (editing?.id === item.id) setEditing(null)
    setMessage({ type: "success", text: `تم حذف «${item.name}» من المتجر.` })
  }

  const handleReset = (item: MiradItem) => {
    resetCatalogItem(item.id)
    if (editing?.id === item.id) setEditing(null)
    setMessage({ type: "success", text: `تمت إعادة «${item.name}» إلى بياناتها الأصلية.` })
  }

  const handleSaved = (item: MiradItem) => {
    setEditing(null)
    setIsNew(false)
    setMessage({
      type: "success",
      text: `تم حفظ «${item.name}» — التعديل ظاهر الآن في المتجر.`,
    })
  }

  return (
    <main className="arabic">
      <div className="mx-auto max-w-7xl px-4 py-8">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-primary-950">{labels.title}</h1>
            <p className="mt-1 text-sm text-gray-600">{labels.subtitle}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={kind === "product" ? "/admin/packages/" : "/admin/products/"}
              className="rounded-brand border border-primary-200 bg-white px-4 py-2 text-sm font-medium text-primary-800 hover:bg-primary-50"
            >
              {kind === "product" ? "إدارة الباكدجات" : "إدارة المنتجات"}
            </Link>
            <button type="button" onClick={startAdd} className="btn-primary">
              {labels.add}
            </button>
          </div>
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

        <section className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
          <MiniStat label="الإجمالي" value={counts.total} />
          <MiniStat label="متوفر" value={counts.available} tone="green" />
          <MiniStat label="نفذت الكمية" value={counts.out} tone="red" />
          <MiniStat label="مخفي" value={counts.hidden} tone="gray" />
          <MiniStat label="مميز بالرئيسية" value={counts.featured} tone="amber" />
          <MiniStat label="مخزون منخفض" value={counts.low} tone="amber" />
        </section>

        {editing ? (
          <ItemEditor
            key={`${editing.id}-${isNew ? "new" : "edit"}`}
            item={editing}
            isNew={isNew}
            kind={kind}
            sectionOptions={sectionOptions}
            allProducts={products}
            onCancel={() => {
              setEditing(null)
              setIsNew(false)
            }}
            onSaved={handleSaved}
            onError={(text) => setMessage({ type: "error", text })}
          />
        ) : null}

        <section className="card mb-5">
          <label htmlFor="catalog-search" className="mb-1 block text-xs font-medium text-gray-600">
            بحث بالاسم أو الوزن أو المعرّف
          </label>
          <input
            id="catalog-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="input-field"
            placeholder={kind === "product" ? "مثال: السدر أو 200 جم" : "مثال: الفخامة"}
          />
        </section>

        <BulkEditor items={source} />

        <section className="overflow-hidden rounded-brand border border-primary-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
            <h2 className="font-bold text-primary-950">
              {kind === "product" ? "المنتجات الفردية" : "الباكدجات"}
            </h2>
            <span className="text-xs text-gray-500">{filtered.length} عنصر</span>
          </div>

          {!ready ? (
            <p className="px-4 py-10 text-center text-sm text-gray-500">جارٍ التحميل…</p>
          ) : filtered.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-gray-500">{labels.empty}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-primary-100 bg-primary-50/60 text-right text-xs text-primary-900">
                    <th className="px-3 py-3">الصنف</th>
                    <th className="px-3 py-3">السعر</th>
                    <th className="px-3 py-3">الأوزان</th>
                    <th className="px-3 py-3">المخزون</th>
                    <th className="px-3 py-3">الحالة (تبديل سريع)</th>
                    <th className="px-3 py-3">مميز</th>
                    <th className="px-3 py-3">إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => {
                    const first = item.variants[0]
                    const stock = itemStock(item)
                    const meta = AVAILABILITY_META[item.availability]
                    const customized = hasCatalogCustomizations(item.id)
                    return (
                      <tr key={item.id} className="border-b border-gray-100 align-top">
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={item.image_url}
                              alt=""
                              className="h-12 w-12 rounded-brand border border-gray-100 object-cover"
                            />
                            <div>
                              <div className="font-bold text-gray-900">{item.name}</div>
                              <div className="text-[11px] text-gray-500">
                                #{item.id} • {SECTION_LABELS[item.section]}
                              </div>
                              {customized ? (
                                <span className="mt-1 inline-block rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                                  معدّل من الإدارة
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="font-bold text-primary-950">
                            {first ? formatEGP(first.price) : "—"}
                          </div>
                          {first?.compare_at_price ? (
                            <div className="text-[11px] text-gray-400 line-through">
                              {formatEGP(first.compare_at_price)}
                            </div>
                          ) : null}
                        </td>
                        <td className="px-3 py-3 text-xs text-gray-600">
                          {item.variants.map((variant) => (
                            <div key={variant.id}>{variant.label}</div>
                          ))}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`font-bold ${
                              stock <= 0 ? "text-red-700" : stock <= 10 ? "text-amber-700" : "text-primary-900"
                            }`}
                          >
                            {stock}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <button
                            type="button"
                            onClick={() => setCatalogAvailability(item.id, meta.next)}
                            className={`rounded-full border px-3 py-1 text-[11px] font-bold ${meta.badgeClass}`}
                            title="اضغطي للتبديل إلى الحالة التالية"
                          >
                            {meta.label} ↻
                          </button>
                        </td>
                        <td className="px-3 py-3">
                          <button
                            type="button"
                            onClick={() => toggleCatalogFeatured(item.id)}
                            className={`rounded-full border px-3 py-1 text-[11px] font-bold ${
                              item.is_featured
                                ? "border-amber-200 bg-amber-100 text-amber-900"
                                : "border-gray-200 bg-gray-50 text-gray-600"
                            }`}
                            aria-pressed={item.is_featured}
                          >
                            {item.is_featured ? "مميز ★" : "تمييز ☆"}
                          </button>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => startEdit(item)}
                              className="rounded-brand border border-primary-200 bg-primary-50 px-2 py-1 text-[11px] font-medium text-primary-800 hover:bg-primary-100"
                            >
                              تعديل
                            </button>
                            <a
                              href={getItemHref(item)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-brand border border-gray-200 px-2 py-1 text-[11px] font-medium text-gray-700 hover:bg-gray-50"
                            >
                              عرض
                            </a>
                            {customized ? (
                              <button
                                type="button"
                                onClick={() => handleReset(item)}
                                className="rounded-brand border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800 hover:bg-amber-100"
                              >
                                إعادة تعيين
                              </button>
                            ) : null}
                            <button
                              type="button"
                              onClick={() => handleDelete(item)}
                              className="rounded-brand border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100"
                            >
                              حذف
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <p className="mt-4 text-xs leading-6 text-gray-500">
          التعديلات تُحفظ في هذا المتصفح وتظهر فوراً في المتجر. عند نفاذ الكمية يظهر
          للعميلة زر «أعلمني عند التوفر» تلقائياً في صفحة الصنف. العناصر المضافة
          حديثاً تُعرض في القوائم وتفتح على صفحة تفاصيل عامة.
        </p>
      </div>
    </main>
  )
}

function BulkEditor({ items }: { items: MiradItem[] }) {
  const [selected, setSelected] = useState<number[]>([])
  const [action, setAction] = useState<"availability" | "featured" | "price" | "stock">(
    "availability",
  )
  const [availability, setAvailability] = useState<MiradItem["availability"]>("available")
  const [featured, setFeatured] = useState(true)
  const [percent, setPercent] = useState("")
  const [stock, setStock] = useState("")
  const [message, setMessage] = useState<string | null>(null)

  const toggle = (id: number) =>
    setSelected((current) =>
      current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id],
    )

  const apply = () => {
    if (selected.length === 0) {
      setMessage("اختاري عنصراً واحداً على الأقل.")
      return
    }
    const percentValue = Number(percent)
    const stockValue = Number(stock)
    if (action === "price" && (!Number.isFinite(percentValue) || percentValue === 0)) {
      setMessage("اكتبي نسبة سعر صحيحة (مثال: -10).")
      return
    }
    if (action === "stock" && (!Number.isFinite(stockValue) || stockValue < 0)) {
      setMessage("اكتبي مخزوناً صحيحاً.")
      return
    }
    let count = 0
    for (const id of selected) {
      const item = items.find((entry) => entry.id === id)
      if (!item) continue
      let next: MiradItem = item
      if (action === "availability") next = { ...item, availability }
      else if (action === "featured") next = { ...item, is_featured: featured }
      else if (action === "price") {
        next = {
          ...item,
          variants: item.variants.map((variant) => ({
            ...variant,
            price: Math.max(0, Math.round(variant.price * (1 + percentValue / 100))),
          })),
        }
      } else {
        next = {
          ...item,
          variants: item.variants.map((variant) => ({
            ...variant,
            stock_quantity: Math.floor(stockValue),
          })),
        }
      }
      saveCatalogItem(next)
      count += 1
    }
    setSelected([])
    setMessage(`تم تحديث ${count} عنصراً في البراند النشط.`)
  }

  return (
    <section className="card mb-5">
      <h2 className="font-bold text-primary-950">تحديث جماعي</h2>
      <p className="mt-1 text-xs text-gray-500">
        اختاري العناصر ثم طبّقي التغيير على البراند النشط فقط.
      </p>
      <div className="mt-3 max-h-44 space-y-1 overflow-y-auto rounded-brand border border-gray-100 p-2">
        {items.length === 0 ? (
          <p className="text-xs text-gray-500">لا توجد عناصر.</p>
        ) : (
          items.map((item) => (
            <label key={item.id} className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={selected.includes(item.id)}
                onChange={() => toggle(item.id)}
              />
              <span className="flex-1">{item.name}</span>
              <span className="text-gray-400">#{item.id}</span>
            </label>
          ))
        )}
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block text-xs">
          الإجراء
          <select
            value={action}
            onChange={(event) => setAction(event.target.value as typeof action)}
            className="input-field py-1"
          >
            <option value="availability">حالة التوفر</option>
            <option value="featured">التمييز</option>
            <option value="price">تعديل السعر بنسبة</option>
            <option value="stock">ضبط المخزون</option>
          </select>
        </label>
        {action === "availability" ? (
          <label className="block text-xs">
            الحالة
            <select
              value={availability}
              onChange={(event) =>
                setAvailability(event.target.value as MiradItem["availability"])
              }
              className="input-field py-1"
            >
              <option value="available">متوفر</option>
              <option value="out_of_stock">نفذت الكمية</option>
              <option value="hidden">مخفي</option>
            </select>
          </label>
        ) : null}
        {action === "featured" ? (
          <label className="flex items-center gap-2 pt-4 text-xs">
            <input
              type="checkbox"
              checked={featured}
              onChange={(event) => setFeatured(event.target.checked)}
            />
            مميز بالرئيسية
          </label>
        ) : null}
        {action === "price" ? (
          <label className="block text-xs">
            النسبة %
            <input
              value={percent}
              onChange={(event) => setPercent(event.target.value)}
              type="number"
              className="input-field py-1"
              placeholder="مثال: -10"
            />
          </label>
        ) : null}
        {action === "stock" ? (
          <label className="block text-xs">
            المخزون لكل خيار
            <input
              value={stock}
              onChange={(event) => setStock(event.target.value)}
              type="number"
              min={0}
              className="input-field py-1"
            />
          </label>
        ) : null}
        <div className="flex items-end">
          <button type="button" onClick={apply} className="btn-primary px-4 py-2 text-xs">
            تطبيق على المحدد
          </button>
        </div>
      </div>
      {message ? <p className="mt-2 text-xs font-bold text-primary-700">{message}</p> : null}
    </section>
  )
}

function MiniStat({
  label,
  value,
  tone = "default",
}: {
  label: string
  value: number
  tone?: "default" | "green" | "red" | "gray" | "amber"
}) {
  const tones: Record<string, string> = {
    default: "text-primary-950",
    green: "text-green-700",
    red: "text-red-700",
    gray: "text-gray-600",
    amber: "text-amber-700",
  }
  return (
    <div className="card">
      <div className="text-xs text-gray-500">{label}</div>
      <div className={`mt-1 text-xl font-bold ${tones[tone]}`}>{value}</div>
    </div>
  )
}

function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-bold text-primary-900">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-[11px] text-gray-500">{hint}</span> : null}
    </label>
  )
}

function ItemEditor({
  item,
  isNew,
  kind,
  sectionOptions,
  allProducts,
  onCancel,
  onSaved,
  onError,
}: {
  item: MiradItem
  isNew: boolean
  kind: "product" | "package"
  sectionOptions: Array<[string, string]>
  allProducts: MiradItem[]
  onCancel: () => void
  onSaved: (item: MiradItem) => void
  onError: (text: string) => void
}) {
  const [form, setForm] = useState<MiradItem>(item)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [newImageUrl, setNewImageUrl] = useState("")

  const patch = (value: Partial<MiradItem>) => setForm((current) => ({ ...current, ...value }))

  // حتى 10 صور: الأولى هي الصورة الأساسية المتوافقة مع image_url.
  const formImages = (() => {
    const list = Array.isArray(form.image_urls) ? form.image_urls.filter(Boolean) : []
    if (list.length > 0) return list.slice(0, 10)
    return form.image_url ? [form.image_url] : []
  })()

  const setFormImages = (next: string[]) => {
    const clean = next.slice(0, 10)
    patch({
      image_urls: clean,
      image_url: clean.find((url) => url.trim()) ?? BRANDS[getActiveBrand()].logoUrl,
    })
  }

  const moveImage = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= formImages.length) return
    const next = [...formImages]
    const [entry] = next.splice(index, 1)
    next.splice(target, 0, entry)
    setFormImages(next)
  }

  const handleImageUpload = async (files: FileList | File[] | null | undefined) => {
    const list = files ? Array.from(files) : []
    if (list.length === 0) return
    const availableSlots = 10 - formImages.length
    if (availableSlots <= 0) {
      setUploadError("الحد الأقصى 10 صور.")
      return
    }
    const batch = list.slice(0, availableSlots)
    const skippedCount = list.length - batch.length
    setUploading(true)
    setUploadError(null)
    const uploadedUrls: string[] = []
    const errors: string[] = []

    for (const file of batch) {
      const result = await uploadImage(file)
      if (result.ok && result.url) {
        uploadedUrls.push(result.url)
      } else {
        errors.push(result.error ?? `تعذّر رفع ${file.name}.`)
      }
    }

    if (uploadedUrls.length > 0) {
      setFormImages([...formImages, ...uploadedUrls].slice(0, 10))
    }

    if (skippedCount > 0 && errors.length > 0) {
      setUploadError(`تم تجاهل ${skippedCount} صورة لتجاوز الحد الأقصى (10 صور)، وتعذّر رفع ${errors.length} صورة.`)
    } else if (skippedCount > 0) {
      setUploadError(`تم رفع ${uploadedUrls.length} صورة وتجاهل ${skippedCount} صورة لتجاوز الحد الأقصى (10 صور).`)
    } else if (errors.length > 0) {
      setUploadError(errors[0])
    }

    setUploading(false)
  }

  const updateVariant = (index: number, value: Partial<MiradVariant>) => {
    setForm((current) => ({
      ...current,
      variants: current.variants.map((variant, i) =>
        i === index ? { ...variant, ...value } : variant,
      ),
    }))
  }

  const addVariant = () => {
    setForm((current) => ({
      ...current,
      variants: [
        ...current.variants,
        {
          id: `${current.id}-${Date.now()}`,
          label: "",
          price: 0,
          compare_at_price: null,
          stock_quantity: 0,
          sku: "",
        },
      ],
    }))
  }

  const removeVariant = (index: number) => {
    setForm((current) => ({
      ...current,
      variants:
        current.variants.length > 1
          ? current.variants.filter((_, i) => i !== index)
          : current.variants,
    }))
  }

  const handleSave = () => {
    const name = form.name.trim()
    if (name.length < 2) {
      onError("اسم الصنف يجب أن يكون حرفين على الأقل.")
      return
    }
    const variants = form.variants
      .map((variant) => ({
        ...variant,
        label: variant.label.trim(),
        price: Number(variant.price) || 0,
        compare_at_price:
          variant.compare_at_price === null || Number(variant.compare_at_price) <= 0
            ? null
            : Number(variant.compare_at_price),
        stock_quantity: Math.max(0, Math.floor(Number(variant.stock_quantity) || 0)),
        sku: variant.sku.trim(),
      }))
      .filter((variant) => variant.label.length > 0)
    if (variants.length === 0) {
      onError("أضيفي وزناً/حجماً واحداً على الأقل مع اسم ظاهر.")
      return
    }
    const saved = saveCatalogItem({
      ...form,
      name,
      tagline: form.tagline.trim(),
      variants,
    })
    onSaved(saved)
  }

  return (
    <section className="card mb-6 border-primary-300">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-primary-950">
          {isNew ? "إضافة عنصر جديد" : `تعديل: ${item.name}`}
        </h2>
        <span className="rounded-full bg-primary-100 px-3 py-1 text-[11px] font-bold text-primary-800">
          {kind === "product" ? "منتج فردي" : "باكدج"}
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Field label="الاسم">
          <input
            value={form.name}
            onChange={(event) => patch({ name: event.target.value })}
            className="input-field"
            placeholder="اسم المنتج أو الباكدج"
          />
        </Field>

        <Field label="وصف قصير (يظهر في البطاقة)">
          <input
            value={form.tagline}
            onChange={(event) => patch({ tagline: event.target.value })}
            className="input-field"
            placeholder="جملة قصيرة عن الصنف"
          />
        </Field>

        {kind === "product" ? (
          <Field label="القسم">
            <select
              value={form.section}
              onChange={(event) => patch({ section: event.target.value as MiradSection })}
              className="input-field"
            >
              {sectionOptions.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
        ) : null}

        {kind === "package" ? (
          <Field label="مكونات الباكدج (منتجات مرتبطة)">
            <div className="grid max-h-48 gap-1 overflow-y-auto rounded-brand border border-gray-100 p-2 sm:grid-cols-2">
              {allProducts.length === 0 ? (
                <p className="text-xs text-gray-500">لا توجد منتجات في هذا البراند بعد.</p>
              ) : (
                allProducts.map((entry) => (
                  <label key={entry.id} className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={(form.package_item_ids ?? []).includes(entry.id)}
                      onChange={(event) => {
                        const current = form.package_item_ids ?? []
                        patch({
                          package_item_ids: event.target.checked
                            ? [...current, entry.id]
                            : current.filter((id) => id !== entry.id),
                        })
                      }}
                    />
                    <span className="flex-1">{entry.name}</span>
                    <span className="text-gray-500">{entry.variants[0]?.price ?? 0} ج</span>
                  </label>
                ))
              )}
            </div>
          </Field>
        ) : null}

        {kind === "package"
          ? (() => {
              const health = packagePricingHealth(form, allProducts)
              if (!health.hasComponents) return null
              return (
                <div
                  className={`rounded-brand border px-3 py-2 text-xs leading-6 ${
                    health.warning
                      ? "border-amber-300 bg-amber-50 text-amber-900"
                      : "border-green-200 bg-green-50 text-green-800"
                  }`}
                >
                  <p className="font-bold">صحة تسعير الباكدج</p>
                  <p>
                    مجموع المكونات: {health.componentsTotal} ج | سعر الباكدج:{" "}
                    {health.packagePrice} ج
                    {health.compareAtPrice !== null
                      ? ` | السعر السابق: ${health.compareAtPrice} ج`
                      : ""}
                  </p>
                  {health.warning ? (
                    health.reasons.map((reason) => <p key={reason}>- {reason}</p>)
                  ) : (
                    <p>- التسعير متسق مع المكونات.</p>
                  )}
                </div>
              )
            })()
          : null}

        <Field label="حالة الصنف">
          <select
            value={form.availability}
            onChange={(event) =>
              patch({ availability: event.target.value as ItemAvailability })
            }
            className="input-field"
          >
            <option value="available">متوفر</option>
            <option value="out_of_stock">نفذت الكمية</option>
            <option value="hidden">مخفي من المتجر</option>
          </select>
        </Field>

        <div className="md:col-span-2">
          <Field
            label="صور المنتج (حتى 10 صور)"
            hint="الصورة الأولى هي الأساسية في الكروت. رتّبي الصور بالأسهم لتحديد ترتيب التقليب، ويمكن رفع صورة أو لصق رابط."
          >
            <div className="space-y-2">
              {formImages.map((url, index) => (
                <div
                  key={`${url}-${index}`}
                  className="flex flex-wrap items-center gap-2 rounded-brand border border-gray-100 p-2"
                >
                  <img
                    src={safeImageUrl(url)}
                    alt=""
                    className="h-12 w-12 rounded border border-gray-200 object-cover"
                  />
                  <input
                    value={url}
                    onChange={(event) => {
                      const next = [...formImages]
                      next[index] = event.target.value
                      setFormImages(next)
                    }}
                    className="input-field min-w-40 flex-1 py-1"
                    dir="ltr"
                  />
                  <span className="text-[10px] font-bold text-gray-400">
                    {index === 0 ? "أساسية" : index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => moveImage(index, -1)}
                    disabled={index === 0}
                    className="rounded border border-gray-200 px-2 py-1 text-[11px] text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                    aria-label="تحريك الصورة لأعلى"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => moveImage(index, 1)}
                    disabled={index === formImages.length - 1}
                    className="rounded border border-gray-200 px-2 py-1 text-[11px] text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                    aria-label="تحريك الصورة لأسفل"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormImages(formImages.filter((_, i) => i !== index))}
                    className="rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] text-red-700 hover:bg-red-100"
                  >
                    حذف
                  </button>
                </div>
              ))}
              {formImages.length === 0 ? (
                <p className="text-xs text-gray-500">لا توجد صور بعد.</p>
              ) : null}
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input
                value={newImageUrl}
                onChange={(event) => setNewImageUrl(event.target.value)}
                className="input-field max-w-xs py-1"
                dir="ltr"
                placeholder="https://… أو /images/…"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newImageUrl.trim()) return
                  setFormImages([...formImages, newImageUrl])
                  setNewImageUrl("")
                }}
                disabled={formImages.length >= 10}
                className="rounded-brand border border-primary-200 bg-primary-50 px-3 py-1.5 text-xs font-medium text-primary-800 hover:bg-primary-100 disabled:opacity-50"
              >
                إضافة الصورة
              </button>
              <label className="cursor-pointer rounded-brand border border-primary-200 bg-primary-50 px-3 py-1.5 text-xs font-medium text-primary-800 hover:bg-primary-100">
                {uploading ? "جارٍ الرفع…" : "رفع صور دفعة واحدة (حتى 10 صور / 5MB)"}
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  className="hidden"
                  disabled={uploading || formImages.length >= 10}
                  onChange={(event) => {
                    const selected = event.target.files
                    void handleImageUpload(selected)
                    event.target.value = ""
                  }}
                />
              </label>
              <button
                type="button"
                onClick={() => setFormImages([BRANDS[getActiveBrand()].logoUrl])}
                className="rounded-brand border border-gray-200 px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-50"
              >
                استخدام الشعار الافتراضي
              </button>
              <span className="text-[11px] font-bold text-gray-500">{formImages.length}/10</span>
            </div>
            {uploadError ? <p className="mt-1 text-xs text-red-700">{uploadError}</p> : null}
          </Field>
        </div>

        <div className="md:col-span-2">
          <Field label="الوصف الكامل">
            <textarea
              value={form.description}
              onChange={(event) => patch({ description: event.target.value })}
              className="input-field min-h-24"
              rows={3}
            />
          </Field>
        </div>

        {/* الأوزان والأحجام */}
        <div className="md:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-bold text-primary-900">الأوزان / الأحجام والأسعار</h3>
            <button
              type="button"
              onClick={addVariant}
              className="rounded-brand border border-primary-200 bg-primary-50 px-3 py-1.5 text-xs font-bold text-primary-800 hover:bg-primary-100"
            >
              + إضافة وزن
            </button>
          </div>
          <div className="overflow-x-auto rounded-brand border border-gray-100">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-gray-50 text-right text-gray-600">
                  <th className="px-2 py-2">الوزن/الحجم</th>
                  <th className="px-2 py-2">السعر الأساسي</th>
                  <th className="px-2 py-2">السعر قبل الخصم</th>
                  <th className="px-2 py-2">المخزون</th>
                  <th className="px-2 py-2">SKU</th>
                  <th className="px-2 py-2" />
                </tr>
              </thead>
              <tbody>
                {form.variants.map((variant, index) => (
                  <tr key={variant.id} className="border-t border-gray-100">
                    <td className="px-2 py-2">
                      <input
                        value={variant.label}
                        onChange={(event) => updateVariant(index, { label: event.target.value })}
                        className="input-field py-1.5"
                        placeholder="200 جم"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={0}
                        value={variant.price}
                        onChange={(event) =>
                          updateVariant(index, { price: Number(event.target.value) })
                        }
                        className="input-field py-1.5"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={0}
                        value={variant.compare_at_price ?? ""}
                        onChange={(event) =>
                          updateVariant(index, {
                            compare_at_price:
                              event.target.value === "" ? null : Number(event.target.value),
                          })
                        }
                        className="input-field py-1.5"
                        placeholder="اختياري"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={0}
                        value={variant.stock_quantity}
                        onChange={(event) =>
                          updateVariant(index, {
                            stock_quantity: Number(event.target.value),
                          })
                        }
                        className="input-field py-1.5"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        value={variant.sku}
                        onChange={(event) => updateVariant(index, { sku: event.target.value })}
                        className="input-field py-1.5"
                        dir="ltr"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <button
                        type="button"
                        onClick={() => removeVariant(index)}
                        disabled={form.variants.length <= 1}
                        className="rounded border border-red-200 px-2 py-1 text-[11px] text-red-700 hover:bg-red-50 disabled:opacity-40"
                      >
                        حذف
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <Field label="المكونات" hint="افصلي بين المكونات بفاصلة.">
          <textarea
            value={form.ingredients.join("، ")}
            onChange={(event) => patch({ ingredients: commaToArray(event.target.value) })}
            className="input-field min-h-20"
            rows={2}
          />
        </Field>

        <Field label="طريقة الاستخدام" hint="كل خطوة في سطر.">
          <textarea
            value={arrayToLines(form.usage)}
            onChange={(event) => patch({ usage: linesToArray(event.target.value) })}
            className="input-field min-h-20"
            rows={4}
          />
        </Field>

        {kind === "package" ? (
          <div className="md:col-span-2">
            <Field label="محتويات الباكدج" hint="كل عنصر في سطر.">
              <textarea
                value={arrayToLines(form.package_contents)}
                onChange={(event) =>
                  patch({ package_contents: linesToArray(event.target.value) })
                }
                className="input-field min-h-20"
                rows={3}
              />
            </Field>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-5 md:col-span-2">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.is_featured}
              onChange={(event) => patch({ is_featured: event.target.checked })}
              className="h-4 w-4"
            />
            <span>مميز في الصفحة الرئيسية</span>
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.free_shipping}
              onChange={(event) => patch({ free_shipping: event.target.checked })}
              className="h-4 w-4"
            />
            <span>شحن مجاني</span>
          </label>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2 border-t border-gray-100 pt-4">
        <button type="button" onClick={handleSave} className="btn-primary">
          حفظ التعديلات
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-brand border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
        >
          إلغاء
        </button>
        {!isNew ? (
          <button
            type="button"
            onClick={() => onSaved(duplicateCatalogItem(form))}
            className="rounded bg-primary-100 px-4 py-2 text-sm font-bold text-primary-800 hover:bg-primary-200"
          >
            تكرار
          </button>
        ) : null}
      </div>
    </section>
  )
}
