"use client"

/**
 * «ابدئي من هنا» للزائرات الجديدات: تمييز سريع بين المنتجات المفردة
 * والباكدجات والبرامج الأونلاين حسب البراند النشط.
 */

import Link from "next/link"
import { BRANDS } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"

type Entry = { title: string; text: string; href: string; cta: string }

const CONTENT: Record<"mirad" | "dreyyoo", Entry[]> = {
  mirad: [
    {
      title: "منتجات مفردة",
      text: "سدر، حناء، مشاط، زيوت وأعشاب — اختاري ما يناسب احتياجك.",
      href: "/products/",
      cta: "تصفّحي المنتجات",
    },
    {
      title: "باكدجات",
      text: "مجموعات جاهزة تجمع الأساسيات بسعر أوفر مع كروت استخدام.",
      href: "/packages/",
      cta: "شوفي الباكدجات",
    },
    {
      title: "حكاية البراند",
      text: "اعرفي مِيرَاد وفلسفتها في العناية الطبيعية.",
      href: "/about/",
      cta: "اقرئي الحكاية",
    },
  ],
  dreyyoo: [
    {
      title: "تركيبات وأعشاب",
      text: "مشروبات عشبية، أعشاب مفردة، وعناية خارجية ليومك.",
      href: "/products/",
      cta: "تصفّحي المنتجات",
    },
    {
      title: "باكدجات موفرة",
      text: "جربي كل التركيبات أو احتياجك كامل بسعر أوفر.",
      href: "/packages/#packages",
      cta: "شوفي الباكدجات",
    },
    {
      title: "برامج أونلاين",
      text: "تدريب وتغذية بمتابعة حقيقية لمدة 4 أسابيع.",
      href: "/packages/#online-programs",
      cta: "اعرفي البرامج",
    },
  ],
}

export function StartHere() {
  const { brand } = useActiveBrand()
  const id = brand === "dreyyoo" ? "dreyyoo" : "mirad"
  const entries = CONTENT[id]

  return (
    <section className="mx-auto max-w-7xl px-4 py-12" aria-labelledby="start-here-title">
      <div className="text-center">
        <p className="text-sm font-bold text-primary-600">ابدئي من هنا</p>
        <h2 id="start-here-title" className="mt-2 text-3xl font-bold text-primary-950">
          أول مرة مع {BRANDS[id].nameAr}؟
        </h2>
        <p className="mx-auto mt-2 max-w-2xl text-sm leading-7 text-gray-600">
          اختاري المسار الأنسب لك: منتج مفرد، باكدج، أو برنامج أونلاين.
        </p>
      </div>

      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {entries.map((entry, index) => (
          <article
            key={entry.title}
            className="flex h-full flex-col rounded-brand border border-black/5 bg-white p-6 shadow-sm"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-100 text-sm font-bold text-primary-800">
              {String(index + 1).padStart(2, "0")}
            </span>
            <h3 className="mt-3 text-lg font-bold text-primary-950">{entry.title}</h3>
            <p className="mt-2 flex-1 text-sm leading-7 text-gray-600">{entry.text}</p>
            <Link
              href={entry.href}
              className="mt-4 inline-flex rounded-brand border border-primary-200 bg-primary-50 px-4 py-2 text-sm font-bold text-primary-800 transition-colors hover:bg-primary-100"
            >
              {entry.cta}
            </Link>
          </article>
        ))}
      </div>
    </section>
  )
}
