"use client"

import { createElement, useEffect, useState } from "react"
import {
  PAGE_CONTENT_UPDATED_EVENT,
  getDisplayField,
  type PageKey,
} from "@/lib/store/page-content"
import { BRAND_UPDATED_EVENT } from "@/lib/brand/brand"

type EditableTextProps = {
  page: PageKey
  field: string
  fallback: string
  as?: keyof JSX.IntrinsicElements
  className?: string
  preserveLines?: boolean
}

/**
 * نص قابل للتحرير من Live Editor: يعرض القيمة المحفوظة إن وُجدت
 * وإلا النص الأصلي، ويتحدّث فوراً عند الحفظ. القيمة الابتدائية هي
 * النص الأصلي حتى تتطابق نسخة التصدير الثابت مع أول رسم في المتصفح.
 */
export function EditableText({
  page,
  field,
  fallback,
  as = "span",
  className,
  preserveLines = false,
}: EditableTextProps) {
  const [value, setValue] = useState(fallback)

  useEffect(() => {
    const sync = () => setValue(getDisplayField(page, field))
    sync()
    window.addEventListener(PAGE_CONTENT_UPDATED_EVENT, sync)
    // تغيير البراند يعني محتوى مختلفاً: أعد المزامنة فوراً دون انتظار إعادة تحميل.
    window.addEventListener(BRAND_UPDATED_EVENT, sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener(PAGE_CONTENT_UPDATED_EVENT, sync)
      window.removeEventListener(BRAND_UPDATED_EVENT, sync)
      window.removeEventListener("storage", sync)
    }
  }, [page, field])

  const classes = preserveLines
    ? `whitespace-pre-line ${className ?? ""}`.trim()
    : className

  const handleEditorClick = (e: React.MouseEvent) => {
    if (typeof window === "undefined" || window.parent === window) return
    e.stopPropagation()
    window.parent.postMessage(
      { type: "mirad:select-field", page, field },
      window.location.origin,
    )
  }

  return createElement(
    as,
    {
      className: classes,
      "data-edit-page": page,
      "data-edit-field": field,
      onClick: handleEditorClick,
    },
    value && value.trim() ? value : fallback,
  )
}
