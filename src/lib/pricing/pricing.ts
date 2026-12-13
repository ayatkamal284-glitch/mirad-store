/**
 * حساب الأسعار — طبقة توافق فوق وحدات السلة والشحن.
 * المصدر الحقيقي للشحن: src/lib/shipping/egypt.ts
 * المصدر الحقيقي للسلة: src/lib/cart/cart.ts
 */

import {
  calculateShipping,
  formatEGP,
  readShippingSettings,
  type EgyptProvince,
  type ShippingCalculation,
} from "@/lib/shipping/egypt"

export type { EgyptProvince, ShippingCalculation }
export { calculateShipping, formatEGP, readShippingSettings }

export type PricedCartLine = {
  unitPrice: number
  quantity: number
  freeShipping?: boolean
}

/** المجموع الفرعي قبل الشحن والخصم. */
export function calculateSubtotal(cartItems: PricedCartLine[]): number {
  return cartItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
}

/** هل تحتوي السلة على عنصر بشحن مجاني؟ */
export function hasFreeShippingItem(cartItems: PricedCartLine[]): boolean {
  return cartItems.some((item) => item.freeShipping === true)
}

/** يحسب الشحن مع تمرير المحافظة والمجموع الفرعي. */
export function calculateCartShipping(
  cartItems: PricedCartLine[],
  province: string | null | undefined,
): ShippingCalculation {
  return calculateShipping({
    province,
    subtotal: calculateSubtotal(cartItems),
    hasFreeShippingItem: hasFreeShippingItem(cartItems),
    settings: readShippingSettings(),
  })
}

/** الإجمالي بعد الشحن وقبل الكوبون. */
export function calculateTotalBeforeCoupon(
  subtotal: number,
  shipping: ShippingCalculation,
): number {
  return subtotal + shipping.amount
}

/** الإجمالي النهائي بعد الكوبون، مع منع السالب. */
export function calculateFinalTotal(totalBeforeCoupon: number, discount: number): number {
  return Math.max(0, totalBeforeCoupon - discount)
}
