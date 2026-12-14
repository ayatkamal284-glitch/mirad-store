"use client"

import { useEffect, useState } from "react"
import { WHATSAPP_URL } from "@/lib/catalog/contact"
import { BRAND_UPDATED_EVENT } from "@/lib/brand/brand"
import {
  STORE_CONTENT_UPDATED_EVENT,
  readStoreContent,
  whatsAppUrlFrom,
} from "@/lib/store/settings"

/** رابط واتساب يتحدّث تلقائياً مع رقم المتجر المحفوظ من لوحة التحكم. */
export function StoreWhatsAppLink({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  const [url, setUrl] = useState(WHATSAPP_URL)

  useEffect(() => {
    const sync = () => setUrl(whatsAppUrlFrom(readStoreContent().whatsappNumber))
    sync()
    window.addEventListener(STORE_CONTENT_UPDATED_EVENT, sync)
    window.addEventListener(BRAND_UPDATED_EVENT, sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener(STORE_CONTENT_UPDATED_EVENT, sync)
      window.removeEventListener(BRAND_UPDATED_EVENT, sync)
      window.removeEventListener("storage", sync)
    }
  }, [])

  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  )
}
