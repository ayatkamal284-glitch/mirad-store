"use client"

/**
 * أزرار التواصل العائمة في كل صفحات المتجر للبراند النشط فقط:
 * واتساب بالأسفل، وفوقه مباشرة إنستغرام. كل براند يقرأ رقمه وروابطه
 * من إعدادات المتجر الخاصة به (brandScopedKey) دون خلط.
 */

import { useEffect, useState } from "react"
import { InstagramIcon, PhoneIcon } from "@/components/ui/Icons"
import { BRAND_UPDATED_EVENT } from "@/lib/brand/brand"
import { safeHref } from "@/lib/security/urls"
import {
  DEFAULT_STORE_CONTENT,
  STORE_CONTENT_UPDATED_EVENT,
  readStoreContent,
  whatsAppUrlFrom,
  type StoreContentSettings,
} from "@/lib/store/settings"

export function FloatingContactButtons() {
  const [content, setContent] = useState<StoreContentSettings>(DEFAULT_STORE_CONTENT)

  useEffect(() => {
    const sync = () => setContent(readStoreContent())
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

  const whatsappUrl = whatsAppUrlFrom(content.whatsappNumber)
  const instagramUrl = safeHref(content.instagramUrl)

  return (
    <div
      className="floating-contact fixed bottom-4 left-3 z-50 flex flex-col items-center gap-2 sm:left-4"
      aria-label="تواصل سريع"
    >
      {instagramUrl ? (
        <a
          href={instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="إنستغرام"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-800 text-white shadow-lg transition-transform hover:scale-105 hover:bg-primary-700"
        >
          <InstagramIcon className="h-5 w-5" />
        </a>
      ) : null}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="واتساب"
        className="flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#1EBE5A]"
      >
        <PhoneIcon className="h-5 w-5" />
      </a>
    </div>
  )
}
