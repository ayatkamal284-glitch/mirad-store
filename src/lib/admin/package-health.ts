/**
 * صحة تسعير الباكدج: مقارنة سعر الباكدج (والسعر السابق) بمجموع أسعار
 * المكونات المرتبطة داخل نفس البراند.
 */
import { getDefaultVariant, type MiradItem } from "@/lib/catalog/mirad"

export type PackageHealth = {
  hasComponents: boolean
  components: Array<{ id: number; name: string; price: number }>
  componentsTotal: number
  packagePrice: number
  compareAtPrice: number | null
  differenceFromPrice: number
  differenceFromCompare: number | null
  warning: boolean
  reasons: string[]
}

export function packagePricingHealth(
  pkg: MiradItem,
  catalogItems: MiradItem[],
): PackageHealth {
  const ids = Array.isArray(pkg.package_item_ids) ? pkg.package_item_ids : []
  const components = ids
    .map((id) => catalogItems.find((item) => item.id === id))
    .filter((item): item is MiradItem => Boolean(item))
    .map((item) => ({ id: item.id, name: item.name, price: getDefaultVariant(item).price }))

  const componentsTotal = components.reduce((sum, entry) => sum + entry.price, 0)
  const variant = getDefaultVariant(pkg)
  const packagePrice = variant.price
  const compareAtPrice = variant.compare_at_price

  const reasons: string[] = []
  if (components.length > 0) {
    if (packagePrice > componentsTotal + 1) {
      reasons.push("سعر الباكدج أعلى من مجموع مكوناته")
    }
    if (compareAtPrice !== null && Math.abs(compareAtPrice - componentsTotal) > 1) {
      reasons.push("السعر السابق لا يطابق مجموع المكونات")
    }
    if (ids.length !== components.length) {
      reasons.push("بعض المكونات المرتبطة غير موجودة في الكتالوج")
    }
  }

  return {
    hasComponents: components.length > 0,
    components,
    componentsTotal,
    packagePrice,
    compareAtPrice,
    differenceFromPrice: componentsTotal - packagePrice,
    differenceFromCompare:
      compareAtPrice === null ? null : componentsTotal - compareAtPrice,
    warning: reasons.length > 0,
    reasons,
  }
}
