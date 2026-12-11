/**
 * Shipping & Pricing Logic — Mirad Static Store
 * Automatic shipping calculation by Egypt province
 * Free shipping for Fakhama/Al-Malika packages
 * RTL compatible
 */

import type { CatalogItem, ShippingRate, BrandFilter } from "../db/types"

// Egypt provinces with shipping rates (matching db/schema.sql defaults)
// These correspond to the shipping_rates table entries
type EgyptProvince =
  | 'الرياض'
  | 'جدة'
  | 'المدينة المنورة'
  | 'الدمام'
  | 'مكة المكرمة'

// Default shipping rates — mirror the DB seed data
// Can be overridden via API or admin panel later
const DEFAULT_SHIPPING_RATES: Record<EgyptProvince, { price: number; isFree: boolean; freeAbove: number | null }> = {
  'الرياض': { price: 15.00, isFree: false, freeAbove: null },
  'جدة': { price: 20.00, isFree: false, freeAbove: null },
  'المدينة المنورة': { price: 18.00, isFree: false, freeAbove: null },
  'الدمام': { price: 22.00, isFree: false, freeAbove: null },
  'مكة المكرمة': { price: 25.00, isFree: true, freeAbove: 150.00 },
}

// ============================================================
// Get shipping rate for a province
// ============================================================

export function getShippingRate(province: EgyptProvince): { price: number; isFree: boolean; freeAbove: number | null } {
  return DEFAULT_SHIPPING_RATES[province] || DEFAULT_SHIPPING_RATES['الرياض']
}

// ============================================================
// Check if a package has free shipping (from metadata)
// ============================================================

export function hasFreeShipping(metadataJson: string | null): boolean {
  if (!metadataJson) return false
  try {
    const meta = JSON.parse(metadataJson)
    return meta.free_shipping === true
  } catch {
    return false
  }
}

// ============================================================
// Calculate cart shipping total
// ============================================================

export function calculateCartShipping(cartItems: any[]): { price: number; isFree: boolean; freeAbove: number | null; province: EgyptProvince } {
  // Default to first province if none selected
  const defaultProvince: EgyptProvince = 'الرياض'
  
  // Check if any item in cart has free shipping metadata
  const hasPackageWithFreeShipping = cartItems.some(
    (item) => item.metadata_json && hasFreeShipping(item.metadata_json)
  )

  // If any item in cart has free shipping, apply it
  if (hasPackageWithFreeShipping) {
    return {
      price: 0,
      isFree: true,
      freeAbove: null,
      province: defaultProvince,
    }
  }

  // Otherwise, calculate based on province
  // In a full implementation, province would be selected by user at checkout
  // For now, use default
  const rate = getShippingRate(defaultProvince)
  return {
    price: rate.price,
    isFree: rate.isFree,
    freeAbove: rate.freeAbove,
    province: defaultProvince,
  }
}

// ============================================================
// Calculate order subtotal before shipping and discounts
// ============================================================

export function calculateSubtotal(cartItems: any[]): number {
  let subtotal = 0
  for (const item of cartItems) {
    // Use price from item; if weight selected, could adjust
    subtotal += item.price * item.quantity
  }
  return subtotal
}

// ============================================================
// Calculate total after shipping (but before coupon)
// ============================================================

export function calculateTotalBeforeCoupon(subtotal: number, shipping: ReturnType<typeof calculateCartShipping>): number {
  return subtotal + shipping.price
}

// ============================================================
// Calculate final total after coupon
// ============================================================

export function calculateFinalTotal(totalBeforeCoupon: number, discount: number): number {
  return totalBeforeCoupon - discount
}

// Export province type for use in components
export { EgyptProvince }