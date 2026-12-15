"use client"

/**
 * «اختاري حسب حالتك في اليوم»: روابط سريعة للأقسام المناسبة
 * حسب وقت الزائرة أو حالتها، لكل براند على حدة.
 */

import Link from "next/link"
import { useActiveBrand } from "@/lib/brand/use-brand"

type Mood = { title: string; text: string; href: string }

const MOODS: Record<"mirad" | "dreyyoo", Mood[]> = {
  mirad: [
    {
      title: "روتين صباحي ويومي",
      text: "أساسيات العناية بالشعر والبشرة لبداية اليوم.",
      href: "/products/#hair",
    },
    {
      title: "عناية أسبوعية",
      text: "تقشير وترطيب وروتين جسم أسبوعي.",
      href: "/products/#body",
    },
    {
      title: "هدية أو مناسبة",
      text: "باكدجات جاهزة مع كارتات استخدام وهدية.",
      href: "/packages/",
    },
  ],
  dreyyoo: [
    {
      title: "بداية يومك",
      text: "إقبال: باور وتركيز وهضم.",
      href: "/products/#herbal-blends",
    },
    {
      title: "نهاية يومك",
      text: "صفا: روقان واسترخاء ونوم هادي.",
      href: "/products/#herbal-blends",
    },
    {
      title: "وقت البريود",
      text: "Pinkie: راحة من المغص والنفخة.",
      href: "/products/#herbal-blends",
    },
    {
      title: "برنامج ومتابعة",
      text: "برامج تدريب وتغذية أونلاين 4 أسابيع.",
      href: "/packages/#online-programs",
    },
  ],
}

export function ChooseByMood() {
  const { brand } = useActiveBrand()
  const id = brand === "dreyyoo" ? "dreyyoo" : "mirad"
  const moods = MOODS[id]

  return (
    <section className="bg-white py-12" aria-labelledby="choose-mood-title">
      <div className="mx-auto max-w-7xl px-4">
        <div className="text-center">
          <p className="text-sm font-bold text-primary-600">اختيار سريع</p>
          <h2 id="choose-mood-title" className="mt-2 text-3xl font-bold text-primary-950">
            اختاري حسب حالتك في اليوم
          </h2>
        </div>
        <div className={`mt-8 grid gap-4 sm:grid-cols-2 ${id === "dreyyoo" ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
          {moods.map((mood) => (
            <Link
              key={mood.title}
              href={mood.href}
              className="group rounded-brand border border-black/5 bg-surface p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-md"
            >
              <h3 className="text-base font-bold text-primary-950 group-hover:text-primary-700">
                {mood.title}
              </h3>
              <p className="mt-1 text-sm leading-6 text-gray-600">{mood.text}</p>
              <span className="mt-3 inline-block text-xs font-bold text-primary-600">
                تصفّحي المناسب
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
