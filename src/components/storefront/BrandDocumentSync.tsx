"use client"

/**
 * يثبّت البراند النشط على عنصر <html> كـ data-brand
 * ليستخدمه CSS في عزل أقسام الواجهة الخاصة بكل براند دون لمس محتوى مِيرَاد.
 */

import { useEffect } from "react"
import { useActiveBrand } from "@/lib/brand/use-brand"

export function BrandDocumentSync() {
  const { brand } = useActiveBrand()

  useEffect(() => {
    const root = document.documentElement
    if (brand) root.dataset.brand = brand
    else delete root.dataset.brand
  }, [brand])

  return null
}
