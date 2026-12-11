/**
 * Coupon/Promotion Logic — Mirad Static Store
 * Validate coupon codes, calculate discounts
 * Check minimum order amount, usage limits, expiration
 * RTL compatible
 */

import type { CatalogItem } from "../db/types"

// Coupon type
type CouponType = 'percentage' | 'fixed'

interface CouponRule {
  code: string
  type: CouponType
  value: number  // percentage (1-100) or fixed amount
  minOrderAmount: number | null  // minimum order to apply
  maxUses: number | null  // total uses across all customers (null = unlimited)
  usesCount: number  // current uses
  isActive: boolean
  expiresAt: string | null  // ISO date string or null
  brand_id: string
}

// In-memory coupon store (will be populated from DB schema in production)
// Mirad default coupons (matching db/seed-mirad.sql)
const COUPONS: CouponRule[] = [
  {
    code: 'WELCOME10',
    type: 'percentage',
    value: 10,
    minOrderAmount: 50.0,
    maxUses: null,
    usesCount: 0,
    isActive: true,
    expiresAt: null,
    brand_id: 'mirad',
  },
  {
    code: 'SAVE5',
    type: 'fixed',
    value: 5,
    minOrderAmount: null,
    maxUses: null,
    usesCount: 0,
    isActive: true,
    expiresAt: null,
    brand_id: 'mirad',
  },
]

// ============================================================
// Get coupon by code
// ============================================================

export function getCoupon(code: string): CouponRule | null {
  const upperCode = code.toUpperCase()
  return COUPONS.find((c) => c.code.toUpperCase() === upperCode) ?? null
}

// ============================================================
// Validate coupon against order
// ============================================================

export function validateCoupon(
  code: string,
  orderTotal: number
): {
  isValid: boolean
  coupon: CouponRule | null
  discountAmount: number
  error?: string
} {
  const coupon = getCoupon(code)

  if (!coupon) {
    return {
      isValid: false,
      coupon: null,
      discountAmount: 0,
      error: 'كوبون غير صالح',
    }
  }

  // Check if active
  if (!coupon.isActive) {
    return {
      isValid: false,
      coupon: null,
      discountAmount: 0,
      error: 'كوبون غير فعال حالياً',
    }
  }

  // Check expiration
  if (coupon.expiresAt) {
    const expiresDate = new Date(coupon.expiresAt)
    const now = new Date()
    if (now > expiresDate) {
      return {
        isValid: false,
        coupon: null,
        discountAmount: 0,
        error: 'انتهى صلاحية الكوبون',
      }
    }
  }

  // Check minimum order amount
  if (coupon.minOrderAmount !== null && orderTotal < coupon.minOrderAmount) {
    return {
      isValid: false,
      coupon: null,
      discountAmount: 0,
      error: `الحد الأدنى للطلب هو ${coupon.minOrderAmount} ر.س`,
    }
  }

  // Check usage limits
  if (coupon.maxUses !== null && coupon.usesCount >= coupon.maxUses) {
    return {
      isValid: false,
      coupon: null,
      discountAmount: 0,
      error: 'وصل الكوبون إلى الحد الأقصى من مرات الاستخدام',
    }
  }

  // Calculate discount amount
  let discountAmount = 0
  if (coupon.type === 'percentage') {
    discountAmount = Math.round((orderTotal * coupon.value) / 100)
    // Ensure discount doesn't exceed order total
    discountAmount = Math.min(discountAmount, orderTotal)
  } else if (coupon.type === 'fixed') {
    discountAmount = coupon.value
    // Ensure discount doesn't exceed order total
    discountAmount = Math.min(discountAmount, orderTotal)
  }

  return {
    isValid: true,
    coupon,
    discountAmount,
  }
}

// ============================================================
// Apply coupon to cart state
// ============================================================

export function applyCouponToCart(code: string, cart: any): {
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

  // Apply discount
  const newDiscount = validation.discountAmount
  const newTotalAfterDiscount = cart.totalBeforeDiscount - newDiscount

  return {
    success: true,
    discountAmount: newDiscount,
    error: undefined,
    newTotalAfterDiscount,
  }
}

// ============================================================
// Increment coupon usage count (called after successful order)
// ============================================================

export function incrementCouponUsage(code: string): void {
  const coupon = getCoupon(code)
  if (coupon) {
    // In a real app, this would update the DB
    // For now, just log
    console.log(`Coupon ${code} usage incremented (was: ${coupon.usesCount})`)
  }
}

// Export coupon types for components
export type { CouponRule, CouponType }