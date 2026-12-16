"use client"

/**
 * سلة مِيرَاد — مصدر الحقيقة الوحيد لحالة السلة في الواجهة الثابتة.
 * تُحفظ في localStorage وتُطلق حدث `mirad:cart-updated` ليحدّث الهيدر العدّاد.
 */

import { useEffect, useMemo, useState } from "react"
import type { MiradItem, MiradSection, MiradVariant } from "@/lib/catalog/mirad"
import { BRANDS, getActiveBrand, isBrandId, type BrandId } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"

export const CART_STORAGE_KEY = "mirad_cart"
export const CART_UPDATED_EVENT = "mirad:cart-updated"
export const MAX_LINE_QUANTITY = 99

export type CartItemType = "product" | "package"

export type CartItem = {
  /** مفتاح السطر داخل السلة: البراند + النوع + المعرّف + المتغيّر */
  key: string
  brand_id: BrandId
  id: number
  type: CartItemType
  /** قسم المنتج — يميز البرامج الأونلاين (لا تحتاج شحناً). */
  section?: MiradSection
  name: string
  variantId: string
  variantLabel: string
  sku: string
  unitPrice: number
  compareAtPrice: number | null
  imageUrl: string
  quantity: number
  freeShipping: boolean
}

export type CartState = {
  items: CartItem[]
}

export const EMPTY_CART: CartState = { items: [] }

export function cartLineKey(
  brand: BrandId,
  type: CartItemType,
  id: number,
  variantId: string,
): string {
  return `${brand}:${type}:${id}:${variantId}`
}

export function createCartItem(
  item: MiradItem,
  variant: MiradVariant,
  quantity = 1,
  brand: BrandId = getActiveBrand(),
): CartItem {
  return {
    key: cartLineKey(brand, item.type, item.id, variant.id),
    brand_id: brand,
    id: item.id,
    type: item.type,
    section: item.section,
    name: item.name,
    variantId: variant.id,
    variantLabel: variant.label,
    sku: variant.sku,
    unitPrice: variant.price,
    compareAtPrice: variant.compare_at_price,
    imageUrl: item.image_url,
    quantity: clampQuantity(quantity),
    freeShipping: item.free_shipping,
  }
}

function clampQuantity(value: number): number {
  if (!Number.isFinite(value)) return 1
  return Math.min(MAX_LINE_QUANTITY, Math.max(1, Math.floor(value)))
}

function normalizeItem(raw: unknown): CartItem | null {
  if (!raw || typeof raw !== "object") return null
  const source = raw as Record<string, unknown>

  const id = Number(source.id)
  if (!Number.isFinite(id)) return null

  const type: CartItemType = source.type === "package" ? "package" : "product"
  const brand: BrandId = isBrandId(source.brand_id) ? source.brand_id : "mirad"

  let meta: Record<string, unknown> = {}
  if (typeof source.metadata_json === "string") {
    try {
      const parsed = JSON.parse(source.metadata_json)
      if (parsed && typeof parsed === "object") meta = parsed as Record<string, unknown>
    } catch {
      meta = {}
    }
  }

  const variantId =
    typeof source.variantId === "string"
      ? source.variantId
      : typeof meta.variantId === "string"
        ? meta.variantId
        : String(id)

  const name =
    typeof source.name === "string"
      ? source.name
      : typeof source.name_ar === "string"
        ? source.name_ar
        : `منتج ${BRANDS[brand].nameAr}`

  const variantLabel =
    typeof source.variantLabel === "string"
      ? source.variantLabel
      : typeof meta.variantLabel === "string"
        ? meta.variantLabel
        : "الخيار الافتراضي"

  const sku =
    typeof source.sku === "string"
      ? source.sku
      : typeof meta.sku === "string"
        ? meta.sku
        : ""

  const unitPrice = Number(source.unitPrice ?? source.price ?? 0)
  const compareAtRaw = Number(source.compareAtPrice ?? source.compare_at_price ?? 0)
  const quantity = Number(source.quantity ?? 1)

  return {
    key:
      typeof source.key === "string"
        ? source.key
        : cartLineKey(brand, type, id, variantId),
    brand_id: brand,
    id,
    type,
    section: typeof source.section === "string" ? (source.section as MiradSection) : undefined,
    name,
    variantId,
    variantLabel,
    sku,
    unitPrice: Number.isFinite(unitPrice) ? unitPrice : 0,
    compareAtPrice: Number.isFinite(compareAtRaw) && compareAtRaw > 0 ? compareAtRaw : null,
    imageUrl:
      typeof source.imageUrl === "string"
        ? source.imageUrl
        : typeof source.image_url === "string"
          ? source.image_url
          : BRANDS[brand].logoUrl,
    quantity: clampQuantity(quantity),
    freeShipping: source.freeShipping === true || source.free_shipping === true,
  }
}

export function readCart(): CartState {
  if (typeof window === "undefined") return EMPTY_CART
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY)
    if (!raw) return EMPTY_CART
    const parsed = JSON.parse(raw)
    const items: unknown[] = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.items)
        ? parsed.items
        : []
    const normalized = items
      .map(normalizeItem)
      .filter((item): item is CartItem => item !== null)
    return { items: dedupe(normalized) }
  } catch {
    return EMPTY_CART
  }
}

function dedupe(items: CartItem[]): CartItem[] {
  const map = new Map<string, CartItem>()
  for (const item of items) {
    const existing = map.get(item.key)
    if (existing) {
      existing.quantity = clampQuantity(existing.quantity + item.quantity)
    } else {
      map.set(item.key, { ...item })
    }
  }
  return Array.from(map.values())
}

export function writeCart(state: CartState): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ items: state.items }))
    window.dispatchEvent(new Event(CART_UPDATED_EVENT))
  } catch {
    // التخزين المحلي قد يكون معطلاً — نتجاهل بهدوء
  }
}

export function addToCart(item: CartItem, quantity = 1): CartState {
  const current = readCart()
  const index = current.items.findIndex((line) => line.key === item.key)
  const nextItems = [...current.items]

  if (index >= 0) {
    nextItems[index] = {
      ...nextItems[index],
      quantity: clampQuantity(nextItems[index].quantity + quantity),
    }
  } else {
    nextItems.push({ ...item, quantity: clampQuantity(quantity) })
  }

  const next = { items: nextItems }
  writeCart(next)
  return next
}

export function updateCartQuantity(key: string, quantity: number): CartState {
  const current = readCart()
  const nextItems =
    quantity <= 0
      ? current.items.filter((line) => line.key !== key)
      : current.items.map((line) =>
          line.key === key ? { ...line, quantity: clampQuantity(quantity) } : line,
        )
  const next = { items: nextItems }
  writeCart(next)
  return next
}

export function removeFromCart(key: string): CartState {
  const next = { items: readCart().items.filter((line) => line.key !== key) }
  writeCart(next)
  return next
}

/** بنود السلة الخاصة ببراند واحد فقط (التخزين مشترك لكن كل براند يرى سلته). */
export function filterCartByBrand(state: CartState, brand: BrandId): CartState {
  return { items: state.items.filter((line) => line.brand_id === brand) }
}

/** يفرّغ سلة البراند النشط فقط ويُبقي سلة البراند الآخر في التخزين. */
export function clearCart(brand: BrandId = getActiveBrand()): void {
  writeCart({ items: readCart().items.filter((line) => line.brand_id !== brand) })
}

export function getCartCount(state?: CartState): number {
  const cartState = state ?? readCart()
  return cartState.items.reduce((sum, line) => sum + line.quantity, 0)
}

export function getCartSubtotal(state?: CartState): number {
  const cartState = state ?? readCart()
  return cartState.items.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0)
}

/** هل السطر برنامج أونلاين (لا يحتاج شحناً)؟ */
export function isOnlineProgramLine(line: Pick<CartItem, "section">): boolean {
  return line.section === "online-programs"
}

/** العناصر المادية فقط (كل ما ليس برنامجاً أونلاين). */
export function getPhysicalItems(state?: CartState): CartItem[] {
  return (state ?? readCart()).items.filter((line) => !isOnlineProgramLine(line))
}

/** مجموع العناصر المادية — يُستخدم لحساب الشحن وحد الشحن المجاني. */
export function getPhysicalSubtotal(state?: CartState): number {
  return getPhysicalItems(state).reduce(
    (sum, line) => sum + line.unitPrice * line.quantity,
    0,
  )
}

export function hasPhysicalItems(state?: CartState): boolean {
  return getPhysicalItems(state).length > 0
}

export function hasFreeShippingItem(state?: CartState): boolean {
  // البرامج الأونلاين لا تُسبب شحناً مجانياً للطلبات المختلطة.
  return getPhysicalItems(state).some((line) => line.freeShipping)
}

export function getCartSavings(state?: CartState): number {
  const cartState = state ?? readCart()
  return cartState.items.reduce((sum, line) => {
    if (!line.compareAtPrice || line.compareAtPrice <= line.unitPrice) return sum
    return sum + (line.compareAtPrice - line.unitPrice) * line.quantity
  }, 0)
}

/**
 * Hook يزامن حالة السلة مع localStorage وأحداث التحديث.
 * يجب استخدامه داخل مكوّن عميل فقط.
 */
export function useCart(): { cart: CartState; ready: boolean } {
  const { brand } = useActiveBrand()
  const [allCart, setAllCart] = useState<CartState>(EMPTY_CART)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const sync = () => setAllCart(readCart())
    sync()
    setReady(true)

    const onStorage = (event: StorageEvent) => {
      if (event.key === CART_STORAGE_KEY) sync()
    }
    window.addEventListener("storage", onStorage)
    window.addEventListener(CART_UPDATED_EVENT, sync)
    return () => {
      window.removeEventListener("storage", onStorage)
      window.removeEventListener(CART_UPDATED_EVENT, sync)
    }
  }, [])

  // كل براند يرى سلته فقط، وسلة البراند الآخر تبقى محفوظة في التخزين.
  const cart = useMemo(
    () => filterCartByBrand(allCart, brand ?? "mirad"),
    [allCart, brand],
  )

  return { cart, ready }
}
