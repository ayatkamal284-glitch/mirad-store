"use client"

/**
 * مكتبة وسائط البراند النشط:
 * تجمع صور المنتجات والباكدجات والبرامج والبنرات المستخدمة فعلياً،
 * توضح مصدر كل صورة، وتسهل نسخ الرابط.
 * الحذف/الاستبدال يظل من القسم الأصلي حتى لا يتأثر القسم الآخر.
 */

import { useEffect, useState } from "react"
import { BRANDS } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"
import { useEffectiveCatalog } from "@/lib/catalog/store"
import { getItemImages } from "@/lib/catalog/mirad"
import {
  BANNER_SLOTS,
  BANNERS_UPDATED_EVENT,
  readBanners,
} from "@/lib/store/banners"

type MediaEntry = {
  url: string
  usage: string
  source: string
}

export default function AdminMediaPage() {
  const { brand } = useActiveBrand()
  const activeBrand = brand ?? "mirad"
  const { items, ready } = useEffectiveCatalog()
  const [entries, setEntries] = useState<MediaEntry[]>([])
  const [copied, setCopied] = useState<string | null>(null)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    const sync = () => setRevision((current) => current + 1)
    window.addEventListener(BANNERS_UPDATED_EVENT, sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener(BANNERS_UPDATED_EVENT, sync)
      window.removeEventListener("storage", sync)
    }
  }, [])

  useEffect(() => {
    const map = new Map<string, MediaEntry>()
    const add = (url: string, usage: string, source: string) => {
      const clean = (url ?? "").trim()
      if (!clean || map.has(clean)) return
      map.set(clean, { url: clean, usage, source })
    }

    for (const item of items) {
      const usage = item.type === "package" ? "باكدج / برنامج" : "منتج"
      for (const url of getItemImages(item)) add(url, usage, item.name)
    }

    const banners = readBanners()
    for (const slot of BANNER_SLOTS) {
      banners[slot.id].slides.forEach((slide, index) => {
        add(slide.image_url, `بنر: ${slot.label}`, `صورة ${index + 1}`)
      })
    }

    setEntries([...map.values()])
  }, [items, activeBrand, revision, ready])

  const copyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(url)
      window.setTimeout(() => setCopied(null), 2000)
    } catch {
      setCopied(null)
    }
  }

  return (
    <main className="arabic">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-primary-950">مكتبة الوسائط</h1>
            <p className="mt-1 text-sm text-gray-600">
              كل الصور المستخدمة في البراند النشط، مع مصدرها وأين تُستخدم.
            </p>
          </div>
          <span className="rounded-full bg-primary-100 px-3 py-1 text-xs font-bold text-primary-800">
            البراند: {BRANDS[activeBrand].nameAr}
          </span>
        </header>

        <div className="mb-5 rounded-brand border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-6 text-amber-900">
          لإزالة صورة أو استبدالها، استخدمي القسم الأصلي (المنتجات أو البنرات). لا تحذفي
          ملفات من مكان آخر حتى لا تتأثر صفحة البراند الآخر.
        </div>

        {entries.length === 0 ? (
          <p className="rounded-brand border border-dashed border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
            لا توجد وسائط مسجّلة لهذا البراند بعد. ارفعي صوراً من إدارة المنتجات أو البنرات.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {entries.map((entry) => (
              <article
                key={entry.url}
                className="overflow-hidden rounded-brand border border-primary-100 bg-white shadow-sm"
              >
                <img
                  src={entry.url}
                  alt={entry.source}
                  className="h-40 w-full bg-primary-50 object-contain"
                  loading="lazy"
                />
                <div className="space-y-1 p-3 text-xs">
                  <p className="font-bold text-primary-950">{entry.source}</p>
                  <p className="text-gray-500">{entry.usage}</p>
                  <p className="truncate text-[11px] text-gray-400" dir="ltr" title={entry.url}>
                    {entry.url}
                  </p>
                  <button
                    type="button"
                    onClick={() => void copyUrl(entry.url)}
                    className="mt-1 rounded-brand border border-primary-200 bg-primary-50 px-3 py-1.5 font-bold text-primary-800 hover:bg-primary-100"
                  >
                    {copied === entry.url ? "تم نسخ الرابط" : "نسخ رابط الصورة"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
