"use client"

/**
 * اسم البراند النشط كنص داخل صفحات المتجر المشتركة.
 * أثناء التصيير الأول (قبل قراءة الاختيار من التخزين) يظهر البديل المحايد.
 */

import { BRANDS } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"

export function BrandName({ fallback = "المتجر" }: { fallback?: string }) {
  const { brand } = useActiveBrand()
  return <>{brand ? BRANDS[brand].nameAr : fallback}</>
}
