/**
 * كتالوج المتجر الفعلي — دمج الكتالوج الثابت مع تعديلات لوحة التحكم.
 *
 * التصدير الثابت لا يسمح بكتابة ملفات المصدر؛ لذلك تُحفظ تعديلات الإدارة
 * (إضافة/تعديل/حذف/حالة التوفر) في localStorage، وتُدمج فوق الكتالوج الأساسي
 * عند القراءة. المنتجات المضافة تحصل على صفحة تفاصيل عامة `/item/?id=`.
 */

import { useEffect, useMemo, useState } from "react"
import { postJson } from "@/lib/api/client"
import {
  BRAND_UPDATED_EVENT,
  brandScopedKey,
  getActiveBrand,
  type BrandId,
} from "@/lib/brand/brand"
import {
  getItemStock,
  miradItems,
  type ItemAvailability,
  type MiradItem,
  type MiradSection,
  type MiradVariant,
} from "./mirad"
import { dreyyooItems } from "./dreyyoo"

export const CATALOG_OVERRIDES_KEY = "mirad_catalog_overrides"
export const CATALOG_CUSTOM_KEY = "mirad_catalog_custom"
export const CATALOG_DELETED_KEY = "mirad_catalog_deleted"
export const CATALOG_UPDATED_EVENT = "mirad:catalog-updated"

/** الكتالوج الأساسي الثابت لكل براند (منفصل تماماً بين البراندين). */
function baseItems(brand: BrandId): MiradItem[] {
  return brand === "mirad" ? miradItems : dreyyooItems
}

/** الحقول القابلة للتعديل من لوحة التحكم. */
export type EditableItemFields = Pick<
  MiradItem,
  | "name"
  | "tagline"
  | "description"
  | "suitable_for"
  | "ingredients"
  | "benefits"
  | "features"
  | "usage"
  | "variants"
  | "image_url"
  | "image_urls"
  | "availability"
  | "is_featured"
  | "free_shipping"
  | "package_contents"
  | "package_item_ids"
  | "usage_card"
  | "follow_up_card"
  | "discount_card"
  | "gift"
  | "section"
>

export type CatalogOverride = Partial<EditableItemFields>

type CatalogState = {
  overrides: Record<string, CatalogOverride>
  custom: MiradItem[]
  deleted: number[]
}

const EMPTY_STATE: CatalogState = { overrides: {}, custom: [], deleted: [] }

function isBrowser(): boolean {
  return typeof window !== "undefined"
}

function readState(brand: BrandId = getActiveBrand()): CatalogState {
  if (!isBrowser()) return EMPTY_STATE
  try {
    const overridesRaw = window.localStorage.getItem(brandScopedKey(CATALOG_OVERRIDES_KEY, brand))
    const customRaw = window.localStorage.getItem(brandScopedKey(CATALOG_CUSTOM_KEY, brand))
    const deletedRaw = window.localStorage.getItem(brandScopedKey(CATALOG_DELETED_KEY, brand))

    const parsedOverrides = overridesRaw ? JSON.parse(overridesRaw) : {}
    const overrides: Record<string, CatalogOverride> =
      parsedOverrides && typeof parsedOverrides === "object" && !Array.isArray(parsedOverrides)
        ? (parsedOverrides as Record<string, CatalogOverride>)
        : {}

    const parsedCustom = customRaw ? JSON.parse(customRaw) : []
    const custom: MiradItem[] = Array.isArray(parsedCustom)
      ? (parsedCustom.filter(
          (entry) =>
            entry &&
            typeof entry === "object" &&
            typeof entry.id === "number" &&
            typeof entry.name === "string" &&
            Array.isArray(entry.variants) &&
            entry.variants.length > 0,
        ) as MiradItem[])
      : []

    const parsedDeleted = deletedRaw ? JSON.parse(deletedRaw) : []
    const deleted: number[] = Array.isArray(parsedDeleted)
      ? parsedDeleted.filter((id): id is number => typeof id === "number")
      : []

    return { overrides, custom, deleted }
  } catch {
    return EMPTY_STATE
  }
}

function writeState(state: CatalogState): void {
  if (!isBrowser()) return
  try {
    window.localStorage.setItem(
      brandScopedKey(CATALOG_OVERRIDES_KEY),
      JSON.stringify(state.overrides),
    )
    window.localStorage.setItem(brandScopedKey(CATALOG_CUSTOM_KEY), JSON.stringify(state.custom))
    window.localStorage.setItem(brandScopedKey(CATALOG_DELETED_KEY), JSON.stringify(state.deleted))
    window.dispatchEvent(new Event(CATALOG_UPDATED_EVENT))
  } catch {
    // تجاهل تعذّر التخزين
  }
}

export function isBaseCatalogItem(id: number): boolean {
  return baseItems(getActiveBrand()).some((item) => item.id === id)
}

/** الكتالوج الفعلي بعد التعديلات والحذف والإضافات (لبراند محدد أو النشط). */
export function getEffectiveItems(brand: BrandId = getActiveBrand()): MiradItem[] {
  const state = readState(brand)
  const deleted = new Set(state.deleted)
  const base = baseItems(brand)
    .filter((item) => !deleted.has(item.id))
    .map((item) => {
      const patch = state.overrides[String(item.id)]
      return patch ? { ...item, ...patch } : item
    })
  const custom = state.custom.filter((item) => !deleted.has(item.id))
  return [...base, ...custom]
}

export function getEffectiveItem(id: number): MiradItem | undefined {
  return getEffectiveItems().find((item) => item.id === id)
}

export function getEffectiveProducts(): MiradItem[] {
  return getEffectiveItems().filter((item) => item.type === "product")
}

export function getEffectivePackages(): MiradItem[] {
  return getEffectiveItems().filter((item) => item.type === "package")
}

/** رابط تفاصيل الصنف: مسار ثابت لعناصر مِيرَاد الأساسية، وصفحة عامة لبقية العناصر. */
export function getItemHref(item: MiradItem): string {
  const brand = getActiveBrand()
  if (brand === "mirad" && isBaseCatalogItem(item.id)) {
    return item.type === "package" ? `/packages/${item.id}/` : `/products/${item.id}/`
  }
  return `/item/?id=${item.id}`
}

export function saveCatalogItem(item: MiradItem): MiradItem {
  const state = readState()
  const base = baseItems(getActiveBrand()).find((entry) => entry.id === item.id)

  if (base) {
    const patch: CatalogOverride = {
      name: item.name,
      tagline: item.tagline,
      description: item.description,
      suitable_for: item.suitable_for,
      ingredients: item.ingredients,
      benefits: item.benefits,
      features: item.features,
      usage: item.usage,
      variants: item.variants,
      image_url: item.image_url,
      image_urls: item.image_urls,
      availability: item.availability,
      is_featured: item.is_featured,
      free_shipping: item.free_shipping,
      package_contents: item.package_contents,
      package_item_ids: item.package_item_ids,
      usage_card: item.usage_card,
      follow_up_card: item.follow_up_card,
      discount_card: item.discount_card,
      gift: item.gift,
      section: item.section,
    }
    state.overrides[String(item.id)] = patch
  } else {
    const index = state.custom.findIndex((entry) => entry.id === item.id)
    if (index >= 0) {
      state.custom[index] = item
    } else {
      state.custom.unshift(item)
    }
  }

  state.deleted = state.deleted.filter((id) => id !== item.id)
  writeState(state)
  void postJson("/api/admin/catalog", { action: "save", item, brand: getActiveBrand() })
  return item
}

/** نسخة جديدة من صنف داخل نفس البراند (خيارات وصور ومحتويات ومراجع منسوخة). */
export function duplicateCatalogItem(item: MiradItem): MiradItem {
  const stamp = Date.now()
  return {
    ...item,
    id: nextCatalogId(),
    slug: `${item.slug}-copy-${stamp}`,
    name: `${item.name} (نسخة)`,
    variants: item.variants.map((variant, index) => ({
      ...variant,
      id: `${variant.id}-copy-${stamp}-${index}`,
      sku: `${variant.sku}-COPY-${stamp}-${index}`,
    })),
    image_urls: item.image_urls ? [...item.image_urls] : undefined,
    package_item_ids: item.package_item_ids ? [...item.package_item_ids] : undefined,
    package_contents: [...item.package_contents],
  }
}

export function deleteCatalogItem(id: number): void {
  const state = readState()
  state.custom = state.custom.filter((item) => item.id !== id)
  delete state.overrides[String(id)]
  if (baseItems(getActiveBrand()).some((item) => item.id === id)) {
    state.deleted = Array.from(new Set([...state.deleted, id]))
  }
  writeState(state)
  void postJson("/api/admin/catalog", { action: "delete", id, brand: getActiveBrand() })
}

/** إعادة العنصر الأساسي إلى بياناته الأصلية وحذف كل تخصيصاته. */
export function resetCatalogItem(id: number): void {
  const state = readState()
  delete state.overrides[String(id)]
  state.deleted = state.deleted.filter((entry) => entry !== id)
  writeState(state)
  void postJson("/api/admin/catalog", { action: "reset", id, brand: getActiveBrand() })
}

/** زر التبديل السريع: متوفر / نفذت الكمية / مخفي. */
export function setCatalogAvailability(id: number, availability: ItemAvailability): void {
  const item = getEffectiveItem(id)
  if (!item) return
  saveCatalogItem({ ...item, availability })
}

export function toggleCatalogFeatured(id: number): void {
  const item = getEffectiveItem(id)
  if (!item) return
  saveCatalogItem({ ...item, is_featured: !item.is_featured })
}

/** معرّف جديد للعناصر المضافة من الإدارة (ضمن نطاق البراند النشط). */
export function nextCatalogId(): number {
  const ids = [
    ...baseItems(getActiveBrand()).map((item) => item.id),
    ...readState().custom.map((item) => item.id),
  ]
  return Math.max(100, ...ids) + 1
}

export function hasCatalogCustomizations(id: number): boolean {
  const state = readState()
  return Boolean(state.overrides[String(id)]) || state.deleted.includes(id)
}

/** عنصر فارغ جاهز للنموذج (منتج أو باكدج جديد) للبراند النشط. */
export function createEmptyItem(type: MiradItem["type"]): MiradItem {
  const brand = getActiveBrand()
  const prefix = brand === "mirad" ? "MIRAD" : "DREYYOO"
  const logo = brand === "mirad" ? "/images/mirad/logo-mirad.jpg" : "/images/dreyyoo/logo-dreyyoo.svg"
  return {
    id: nextCatalogId(),
    slug: `custom-${Date.now()}`,
    name: "",
    type,
    section: type === "package" ? "package" : "hair",
    tagline: "",
    description: "",
    suitable_for: "",
    ingredients: [],
    benefits: [],
    features: [],
    usage: [],
    variants: [
      {
        id: `custom-${Date.now()}-1`,
        label: "العبوة الأساسية",
        price: 0,
        compare_at_price: null,
        stock_quantity: 0,
        sku: `${prefix}-CUSTOM-${Date.now()}`,
      },
    ],
    image_url: logo,
    availability: "available",
    is_featured: false,
    free_shipping: false,
    package_contents: [],
    usage_card: [],
    follow_up_card: [],
    discount_card: null,
    gift: null,
  }
}

/** حالة الكتالوج التفاعلية في مكوّنات العميل. */
export function useEffectiveCatalog(): {
  items: MiradItem[]
  products: MiradItem[]
  packages: MiradItem[]
  ready: boolean
} {
  const [items, setItems] = useState<MiradItem[]>(miradItems)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const sync = () => {
      setItems(getEffectiveItems())
      setReady(true)
    }
    sync()
    window.addEventListener(CATALOG_UPDATED_EVENT, sync)
    window.addEventListener(BRAND_UPDATED_EVENT, sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener(CATALOG_UPDATED_EVENT, sync)
      window.removeEventListener(BRAND_UPDATED_EVENT, sync)
      window.removeEventListener("storage", sync)
    }
  }, [])

  return useMemo(
    () => ({
      items,
      products: items.filter((item) => item.type === "product"),
      packages: items.filter((item) => item.type === "package"),
      ready,
    }),
    [items, ready],
  )
}

// ============================================================
// أدوات مساعدة للوحة التحكم
// ============================================================

export type AvailabilityMeta = {
  label: string
  badgeClass: string
  next: ItemAvailability
}

export const AVAILABILITY_META: Record<ItemAvailability, AvailabilityMeta> = {
  available: {
    label: "متوفر",
    badgeClass: "bg-green-100 text-green-800 border-green-200",
    next: "out_of_stock",
  },
  out_of_stock: {
    label: "نفذت الكمية",
    badgeClass: "bg-red-100 text-red-800 border-red-200",
    next: "hidden",
  },
  hidden: {
    label: "مخفي",
    badgeClass: "bg-gray-200 text-gray-700 border-gray-300",
    next: "available",
  },
}

export const SECTION_LABELS: Record<MiradSection, string> = {
  hair: "العناية بالشعر",
  skin: "العناية بالبشرة",
  body: "العناية بالجسم",
  package: "باكدج مِيرَاد",
  "herbal-blends": "المشروبات العشبية",
  "single-herbs": "الأعشاب المفردة",
  "care-snacks": "العناية والسناكس",
  "online-programs": "البرامج الأونلاين",
}

/** مجموع المخزون لكل الأوزان/الأحجام. */
export function itemStock(item: MiradItem): number {
  return getItemStock(item)
}

/** صفوف نصية مبسّطة للمكونات/الاستخدام عند التحرير. */
export function linesToArray(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
}

export function arrayToLines(value: string[]): string {
  return (value ?? []).join("\n")
}

export function commaToArray(value: string): string[] {
  return value
    .split(/[,،]/)
    .map((entry) => entry.trim())
    .filter(Boolean)
}

/** ملخّص مخزون مختصر لكل وزن. */
export function variantSummary(variant: MiradVariant): string {
  return `${variant.label} — ${variant.price} ج (${variant.stock_quantity})`
}
