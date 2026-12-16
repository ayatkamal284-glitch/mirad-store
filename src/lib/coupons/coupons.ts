/**
 * كوبونات مِيرَاد — تحقق وحساب الخصم بالجنيه المصري.
 * يعمل محلياً عبر localStorage، مع مزامنة خلفية إلى Neon عند توفر الجلسة.
 */

import { postJson } from "@/lib/api/client"
import { getActiveBrand, brandScopedKey } from "@/lib/brand/brand"

export type CouponType = "percentage" | "fixed"

export type CouponRule = {
  code: string
  nameAr: string
  type: CouponType
  /** نسبة مئوية (1–100) أو مبلغ ثابت بالجنيه. */
  value: number
  /** الحد الأدنى للمجموع الفرعي قبل الشحن. */
  minOrderAmount: number | null
  /** الحد الأقصى لمرات الاستخدام عبر كل الطلبات، أو null بلا حد. */
  maxUses: number | null
  isActive: boolean
  expiresAt: string | null
  brand_id: string
}

export type CouponValidation = {
  isValid: boolean
  coupon: CouponRule | null
  discountAmount: number
  error?: string
}

const COUPON_USAGE_KEY = "mirad_coupon_usage"
export const CUSTOM_COUPONS_KEY = "mirad_coupons"
const APPLIED_COUPON_KEY = "mirad_coupon_applied"
export const COUPONS_UPDATED_EVENT = "mirad:coupons-updated"

export const DEFAULT_COUPONS: CouponRule[] = [
  {
    code: "WELCOME10",
    nameAr: "كوبون ترحيبي 10%",
    type: "percentage",
    value: 10,
    minOrderAmount: 300,
    maxUses: null,
    isActive: true,
    expiresAt: null,
    brand_id: "mirad",
  },
  {
    code: "SAVE50",
    nameAr: "وفر 50 جنيهاً",
    type: "fixed",
    value: 50,
    minOrderAmount: 500,
    maxUses: null,
    isActive: true,
    expiresAt: null,
    brand_id: "mirad",
  },
]

function readUsage(): Record<string, number> {
  if (typeof window === "undefined") return {}
  try {
    const raw = window.localStorage.getItem(brandScopedKey(COUPON_USAGE_KEY))
    const parsed = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === "object" ? (parsed as Record<string, number>) : {}
  } catch {
    return {}
  }
}

function writeUsage(usage: Record<string, number>): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(brandScopedKey(COUPON_USAGE_KEY), JSON.stringify(usage))
  } catch {
    // تجاهل تعذر التخزين
  }
}

function readCustomCoupons(): CouponRule[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(brandScopedKey(CUSTOM_COUPONS_KEY))
    const parsed = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((entry) => entry && typeof entry === "object" && typeof entry.code === "string")
      .map((entry) => ({
        code: String(entry.code).toUpperCase(),
        nameAr: typeof entry.nameAr === "string" ? entry.nameAr : "كوبون خصم",
        type: entry.type === "fixed" ? "fixed" : "percentage",
        value: Number(entry.value) || 0,
        minOrderAmount:
          entry.minOrderAmount === null || entry.minOrderAmount === undefined
            ? null
            : Number(entry.minOrderAmount),
        maxUses:
          entry.maxUses === null || entry.maxUses === undefined ? null : Number(entry.maxUses),
        isActive: entry.isActive !== false,
        expiresAt: typeof entry.expiresAt === "string" ? entry.expiresAt : null,
        brand_id: "mirad",
      }))
  } catch {
    return []
  }
}

export function listCoupons(): CouponRule[] {
  const custom = readCustomCoupons()
  const byCode = new Map<string, CouponRule>()
  // الكوبونات الافتراضية تخص مِيرَاد فقط؛ DrEyYoO يستخدم كوبوناته من قاعدة بياناته.
  if (getActiveBrand() === "mirad") {
    for (const coupon of DEFAULT_COUPONS) byCode.set(coupon.code, coupon)
  }
  for (const coupon of custom) byCode.set(coupon.code, coupon)
  return Array.from(byCode.values())
}

// ============================================================
// إدارة الكوبونات من لوحة التحكم
// ============================================================

function writeCustomCoupons(coupons: CouponRule[]): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(brandScopedKey(CUSTOM_COUPONS_KEY), JSON.stringify(coupons))
    window.dispatchEvent(new Event(COUPONS_UPDATED_EVENT))
  } catch {
    // تجاهل
  }
}

export type CouponInput = {
  code: string
  nameAr: string
  type: CouponType
  value: number
  minOrderAmount: number | null
  maxUses: number | null
  isActive: boolean
  expiresAt?: string | null
}

export type CouponMutation = {
  success: boolean
  error: string | null
  coupon?: CouponRule
}

function normalizeCouponInput(input: CouponInput): CouponMutation {
  const code = input.code.trim().toUpperCase()
  if (!/^[A-Z0-9_-]{3,32}$/.test(code)) {
    return {
      success: false,
      error: "كود الكوبون يجب أن يكون 3–32 حرفاً إنجليزياً أو رقماً (بدون مسافات).",
    }
  }
  const value = Number(input.value)
  if (!Number.isFinite(value) || value <= 0) {
    return { success: false, error: "قيمة الخصم يجب أن تكون أكبر من صفر." }
  }
  if (input.type === "percentage" && value > 100) {
    return { success: false, error: "نسبة الخصم لا يمكن أن تتجاوز 100%." }
  }
  if (
    input.minOrderAmount !== null &&
    (!Number.isFinite(input.minOrderAmount) || input.minOrderAmount < 0)
  ) {
    return { success: false, error: "الحد الأدنى للطلب غير صالح." }
  }
  if (input.maxUses !== null && (!Number.isInteger(input.maxUses) || input.maxUses < 1)) {
    return { success: false, error: "عدد مرات الاستخدام يجب أن يكون رقماً صحيحاً أكبر من صفر أو فارغاً." }
  }
  return {
    success: true,
    error: null,
    coupon: {
      code,
      nameAr: input.nameAr.trim() || `كوبون ${code}`,
      type: input.type,
      value,
      minOrderAmount: input.minOrderAmount,
      maxUses: input.maxUses,
      isActive: input.isActive,
      expiresAt: input.expiresAt?.trim() ? input.expiresAt : null,
      brand_id: "mirad",
    },
  }
}

/** إنشاء كوبون جديد أو تحديث كوبون بنفس الكود. */
export function saveCoupon(input: CouponInput): CouponMutation {
  const normalized = normalizeCouponInput(input)
  if (!normalized.success || !normalized.coupon) return normalized

  const custom = readCustomCoupons()
  const index = custom.findIndex((coupon) => coupon.code === normalized.coupon!.code)
  if (index >= 0) {
    custom[index] = normalized.coupon
  } else {
    custom.unshift(normalized.coupon)
  }
  writeCustomCoupons(custom)
  void postJson("/api/admin/coupons", {
    action: "save",
    coupon: normalized.coupon,
    brand: getActiveBrand(),
  })
  return { success: true, error: null, coupon: normalized.coupon }
}

/** تعديل جزئي لكوبون (يُنشئ نسخة مخصّصة فوق الافتراضي عند الحاجة). */
export function updateCoupon(
  code: string,
  patch: Partial<Omit<CouponRule, "code" | "brand_id">>,
): CouponMutation {
  const existing = getCoupon(code)
  if (!existing) return { success: false, error: "الكوبون غير موجود." }
  return saveCoupon({
    code: existing.code,
    nameAr: patch.nameAr ?? existing.nameAr,
    type: patch.type ?? existing.type,
    value: patch.value ?? existing.value,
    minOrderAmount:
      patch.minOrderAmount === undefined ? existing.minOrderAmount : patch.minOrderAmount,
    maxUses: patch.maxUses === undefined ? existing.maxUses : patch.maxUses,
    isActive: patch.isActive === undefined ? existing.isActive : patch.isActive,
    expiresAt: patch.expiresAt === undefined ? existing.expiresAt : patch.expiresAt,
  })
}

/** تفعيل/تعطيل كوبون بضغطة واحدة. */
export function toggleCouponActive(code: string): CouponMutation {
  const existing = getCoupon(code)
  if (!existing) return { success: false, error: "الكوبون غير موجود." }
  return updateCoupon(code, { isActive: !existing.isActive })
}

/**
 * حذف التخصيص: الكوبون الافتراضي يعود لقيمته الأصلية،
 * والكوبون المضاف حديثاً يختفي تماماً.
 */
export function deleteCoupon(code: string): CouponMutation {
  const normalized = code.trim().toUpperCase()
  const custom = readCustomCoupons()
  if (!custom.some((coupon) => coupon.code === normalized)) {
    return { success: false, error: "لا يمكن حذف كوبون افتراضي — يمكن تعطيله بدلاً من ذلك." }
  }
  writeCustomCoupons(custom.filter((coupon) => coupon.code !== normalized))
  void postJson("/api/admin/coupons", {
    action: "delete",
    code: normalized,
    brand: getActiveBrand(),
  })
  return { success: true, error: null }
}

export type CouponWithUsage = CouponRule & {
  usage: number
  isDefault: boolean
}

/** كل الكوبونات مع عدد مرات الاستخدام وهل هي افتراضية. */
export function listCouponsWithUsage(): CouponWithUsage[] {
  const customCodes = new Set(readCustomCoupons().map((coupon) => coupon.code))
  return listCoupons().map((coupon) => ({
    ...coupon,
    usage: getCouponUsage(coupon.code),
    isDefault:
      DEFAULT_COUPONS.some((entry) => entry.code === coupon.code) && !customCodes.has(coupon.code),
  }))
}

export function getCoupon(code: string): CouponRule | null {
  const normalized = code.trim().toUpperCase()
  if (!normalized) return null
  return listCoupons().find((coupon) => coupon.code === normalized) ?? null
}

export function getCouponUsage(code: string): number {
  return readUsage()[code.trim().toUpperCase()] ?? 0
}

export function validateCoupon(code: string, orderSubtotal: number): CouponValidation {
  const normalized = code.trim().toUpperCase()

  if (!normalized) {
    return { isValid: false, coupon: null, discountAmount: 0, error: "اكتبي كود الكوبون أولاً" }
  }

  const coupon = getCoupon(normalized)
  if (!coupon) {
    return { isValid: false, coupon: null, discountAmount: 0, error: "كود الكوبون غير صالح" }
  }

  if (!coupon.isActive) {
    return { isValid: false, coupon: null, discountAmount: 0, error: "هذا الكوبون غير فعال حالياً" }
  }

  if (coupon.expiresAt) {
    const expires = new Date(coupon.expiresAt)
    if (!Number.isNaN(expires.getTime()) && Date.now() > expires.getTime()) {
      return { isValid: false, coupon: null, discountAmount: 0, error: "انتهت صلاحية الكوبون" }
    }
  }

  if (coupon.minOrderAmount !== null && orderSubtotal < coupon.minOrderAmount) {
    return {
      isValid: false,
      coupon: null,
      discountAmount: 0,
      error: `الحد الأدنى لاستخدام الكوبون ${formatNumber(coupon.minOrderAmount)} ج`,
    }
  }

  if (coupon.maxUses !== null && getCouponUsage(coupon.code) >= coupon.maxUses) {
    return {
      isValid: false,
      coupon: null,
      discountAmount: 0,
      error: "وصل هذا الكوبون إلى الحد الأقصى من مرات الاستخدام",
    }
  }

  let discountAmount = 0
  if (coupon.type === "percentage") {
    discountAmount = Math.round((orderSubtotal * coupon.value) / 100)
  } else {
    discountAmount = coupon.value
  }
  discountAmount = Math.max(0, Math.min(discountAmount, orderSubtotal))

  if (discountAmount <= 0) {
    return { isValid: false, coupon: null, discountAmount: 0, error: "قيمة الخصم غير صالحة" }
  }

  return { isValid: true, coupon, discountAmount }
}

/** توافق مع النداءات القديمة: يطبّق الكوبون على كائن سلة فيه totalBeforeDiscount. */
export function applyCouponToCart(
  code: string,
  cart: { totalBeforeDiscount: number },
): {
  success: boolean
  discountAmount: number
  error?: string
  newTotalAfterDiscount: number
} {
  const validation = validateCoupon(code, cart.totalBeforeDiscount)
  if (!validation.isValid) {
    return {
      success: false,
      discountAmount: 0,
      error: validation.error,
      newTotalAfterDiscount: cart.totalBeforeDiscount,
    }
  }
  return {
    success: true,
    discountAmount: validation.discountAmount,
    newTotalAfterDiscount: cart.totalBeforeDiscount - validation.discountAmount,
  }
}

export function incrementCouponUsage(code: string): void {
  const normalized = code.trim().toUpperCase()
  if (!normalized) return
  const usage = readUsage()
  usage[normalized] = (usage[normalized] ?? 0) + 1
  writeUsage(usage)
}

export function setAppliedCoupon(code: string | null): void {
  if (typeof window === "undefined") return
  try {
    const key = brandScopedKey(APPLIED_COUPON_KEY)
    if (!code) {
      window.localStorage.removeItem(key)
    } else {
      window.localStorage.setItem(key, code.trim().toUpperCase())
    }
  } catch {
    // تجاهل
  }
}

export function readAppliedCoupon(): string | null {
  if (typeof window === "undefined") return null
  try {
    return window.localStorage.getItem(brandScopedKey(APPLIED_COUPON_KEY))
  } catch {
    return null
  }
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 0 }).format(value)
}
