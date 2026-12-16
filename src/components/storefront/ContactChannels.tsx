"use client"

import { useEffect, useState } from "react"
import { ChatIcon } from "@/components/ui/Icons"
import { BRANDS } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"
import { safeHref } from "@/lib/security/urls"
import {
  DEFAULT_STORE_CONTENT,
  STORE_CONTENT_UPDATED_EVENT,
  formatPhoneDisplay,
  readStoreContent,
  whatsAppUrlFrom,
  type StoreContentSettings,
} from "@/lib/store/settings"

function instagramHandle(url: string, fallback: string): string {
  const clean = url.split("?")[0].replace(/\/+$/, "")
  const handle = clean.split("/").filter(Boolean).pop() ?? fallback
  return handle.startsWith("@") ? handle : `@${handle}`
}

export function ContactChannels() {
  const [content, setContent] = useState<StoreContentSettings>(DEFAULT_STORE_CONTENT)
  const { brand } = useActiveBrand()
  const brandName = BRANDS[brand ?? "mirad"].nameAr

  useEffect(() => {
    const sync = () => setContent(readStoreContent())
    sync()
    window.addEventListener(STORE_CONTENT_UPDATED_EVENT, sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener(STORE_CONTENT_UPDATED_EVENT, sync)
      window.removeEventListener("storage", sync)
    }
  }, [])

  const channels = [
    {
      name: "واتساب",
      description: "أسرع طريقة للاستفسار عن المنتجات، الباكدجات، الشحن، أو متابعة طلب.",
      value: formatPhoneDisplay(content.whatsappNumber),
      href: whatsAppUrlFrom(content.whatsappNumber),
      action: "افتحي محادثة واتساب",
      icon: <ChatIcon className="h-6 w-6" />,
      ltr: true,
    },
    {
      name: "إنستغرام",
      description: `تابعي جديد ${brandName}، آراء العميلات، ونصائح العناية الطبيعية.`,
      value: instagramHandle(content.instagramUrl, brand === "dreyyoo" ? "dr_eyyoo_eg" : "mirad___eg"),
      href: safeHref(content.instagramUrl),
      action: "زيارة حساب إنستغرام",
      icon: "◎",
      ltr: false,
    },
    {
      name: "فيسبوك",
      description: `صفحة ${brandName} على فيسبوك للمنشورات والعروض والتواصل.`,
      value: `صفحة ${brandName}`,
      href: safeHref(content.facebookUrl),
      action: "زيارة صفحة فيسبوك",
      icon: "f",
      ltr: false,
    },
  ]

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {channels.filter((channel) => Boolean(channel.href)).map((channel) => (
        <article key={channel.name} className="flex h-full flex-col rounded-brand border border-black/5 bg-white p-6 shadow-sm">
          <span
            className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-900 text-xl font-bold text-accent-300"
            aria-hidden="true"
          >
            {channel.icon}
          </span>
          <h2 className="mt-4 text-xl font-bold text-primary-950">{channel.name}</h2>
          <p className="mt-1 text-sm leading-7 text-gray-600">{channel.description}</p>
          <p
            className={`mt-4 text-lg font-bold text-primary-900 ${channel.ltr ? "numeric" : ""}`}
            dir={channel.ltr ? "ltr" : undefined}
          >
            {channel.value}
          </p>
          <a
            href={channel.href}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex rounded-brand bg-primary-800 px-4 py-2.5 text-center text-sm font-bold text-white transition-colors hover:bg-primary-700"
          >
            {channel.action}
          </a>
        </article>
      ))}
    </div>
  )
}
