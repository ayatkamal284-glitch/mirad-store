"use client"

import { useEffect, useState } from "react"
import {
  STORE_CONTENT_UPDATED_EVENT,
  readStoreContent,
  type StoreContentSettings,
} from "@/lib/store/settings"

/** نص إضافي تعدّله الإدارة ويظهر أعلى قسم السياسة المقابل. */
export function PolicyCustomNote({
  field,
  title = "تحديث من إدارة المتجر",
}: {
  field: "policyShipping" | "policyReturn" | "policyFaq"
  title?: string
}) {
  const [text, setText] = useState("")

  useEffect(() => {
    const sync = () => setText(readStoreContent()[field])
    sync()
    window.addEventListener(STORE_CONTENT_UPDATED_EVENT, sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener(STORE_CONTENT_UPDATED_EVENT, sync)
      window.removeEventListener("storage", sync)
    }
  }, [field])

  if (!text.trim()) return null

  return (
    <div className="mt-4 rounded-brand border border-accent-300 bg-accent-50 p-4">
      <h3 className="text-sm font-bold text-primary-950">{title}</h3>
      <p className="mt-2 whitespace-pre-line text-sm leading-7 text-gray-700">{text}</p>
    </div>
  )
}

export type { StoreContentSettings }
