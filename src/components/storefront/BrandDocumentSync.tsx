"use client"

/**
 * يثبّت البراند النشط (data-brand) وشكل التخطيط (data-theme) على عنصر <html>
 * ليستخدمهما CSS في العزل والتنسيق دون لمس محتوى البراندات.
 */

import { useEffect } from "react"
import { useActiveBrand } from "@/lib/brand/use-brand"
import { useLayoutTheme } from "@/lib/theme/layout-theme"

export function BrandDocumentSync() {
  const { brand, ready } = useActiveBrand()
  const theme = useLayoutTheme()

  useEffect(() => {
    // لا نمسح قيمة سكربت التحميل قبل معرفة الاختيار (ready)،
    // حتى لا يومض شكل مِيرَاد داخل DrEyYoO أو العكس.
    if (!ready) return
    const root = document.documentElement
    if (brand) root.dataset.brand = brand
    else delete root.dataset.brand
    root.dataset.theme = theme
  }, [brand, ready, theme])

  return null
}
