"use client"

import Link from "next/link"
import { ProductCard } from "@/components/storefront/ProductCard"
import { EditableText } from "@/components/storefront/EditableText"
import { SectionBanner } from "@/components/storefront/SectionBanner"
import { useEffectiveCatalog } from "@/lib/catalog/store"
import { DREYYOO_PREPARATION, DREYYOO_SECTIONS } from "@/lib/catalog/dreyyoo"
import { useActiveBrand } from "@/lib/brand/use-brand"

const MIRAD_SECTIONS = [
  {
    id: "hair",
    title: "العناية بالشعر",
    intro: "أساسيات طبيعية لغسيل وتنعيم وتغذية الشعر، من السدر والمشاط إلى الزيوت والأعشاب.",
  },
  {
    id: "skin",
    title: "العناية بالبشرة",
    intro: "أدوات وروتين لطيف يمنح بشرتك إشراقة طبيعية دون تعقيد.",
  },
  {
    id: "body",
    title: "العناية بالجسم",
    intro: "تقشير طبيعي ونعومة برائحة عشبية منعشة، لروتين جسم أسبوعي بسيط.",
  },
] as const

type ProductsSection = {
  id: string
  title: string
  intro: string
  showPreparation?: boolean
}

export function ProductsView() {
  const { products } = useEffectiveCatalog()
  const { brand } = useActiveBrand()
  const isDreyyoo = brand === "dreyyoo"
  const sections: ProductsSection[] = isDreyyoo
    ? DREYYOO_SECTIONS
    : MIRAD_SECTIONS.map((entry) => ({ id: entry.id, title: entry.title, intro: entry.intro }))
  const visible = products.filter((item) => item.availability !== "hidden")

  return (
    <main className="arabic pb-16">
      {/* رأس الصفحة */}
      <section data-section="catalog-hero" className="bg-primary-950 py-14 text-white">
        <div className="mx-auto max-w-7xl px-4">
          <p className="text-sm font-bold text-accent-300">
            {isDreyyoo ? "كتالوج DrEyYoO" : "كتالوج مِيرَاد"}
          </p>
          <EditableText
            page="products"
            field="heading"
            as="h1"
            className="mt-2 text-4xl font-bold"
            fallback="منتجات العناية الطبيعية"
          />
          <EditableText
            page="products"
            field="intro"
            as="p"
            className="mt-4 max-w-2xl leading-8 text-primary-100"
            fallback="منتجات طبيعية موزعة على ثلاثة أقسام: الشعر، البشرة، والجسم. اختاري القسم ثم تصفّحي الوزن/الحجم والسعر وطريقة الاستخدام بالتفصيل."
            preserveLines
          />
          <p className="mt-2 text-sm font-bold text-accent-300">
            {visible.length} منتجاً معروضاً الآن
          </p>

          {isDreyyoo ? (
            <nav className="mt-6 flex flex-wrap gap-2" aria-label="أقسام منتجات DrEyYoO">
              {DREYYOO_SECTIONS.map((section) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="rounded-full border border-primary-700 bg-primary-900 px-4 py-1.5 text-sm font-bold text-primary-100 transition-colors hover:border-accent-400 hover:text-white"
                >
                  {section.title}
                </a>
              ))}
              <Link
                href="/packages/"
                className="rounded-full bg-accent-500 px-4 py-1.5 text-sm font-bold text-primary-950 transition-colors hover:bg-accent-400"
              >
                الباكدجات
              </Link>
              <Link
                href="/packages/#online-programs"
                className="rounded-full bg-accent-500 px-4 py-1.5 text-sm font-bold text-primary-950 transition-colors hover:bg-accent-400"
              >
                البرامج الأونلاين
              </Link>
            </nav>
          ) : (
            <nav className="mt-6 flex flex-wrap gap-2" aria-label="أقسام المنتجات">
              {MIRAD_SECTIONS.map((section) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="rounded-full border border-primary-700 bg-primary-900 px-4 py-1.5 text-sm font-bold text-primary-100 transition-colors hover:border-accent-400 hover:text-white"
                >
                  {section.title}
                </a>
              ))}
              <Link
                href="/packages/"
                className="rounded-full bg-accent-500 px-4 py-1.5 text-sm font-bold text-primary-950 transition-colors hover:bg-accent-400"
              >
                الباكدجات
              </Link>
            </nav>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4">
        <div className="pt-6 empty:hidden">
          <SectionBanner slot="products" />
        </div>
        {sections.map((section) => {
          const items = visible.filter((item) => item.section === section.id)
          const showPreparation = isDreyyoo && section.showPreparation
          return (
            <section
              key={section.id}
              id={section.id}
              data-section="catalog-group"
              data-group={section.id}
              className="scroll-mt-32 pt-14"
            >
              <div className="mb-6 max-w-2xl">
                <h2 className="text-3xl font-bold text-primary-950">{section.title}</h2>
                <p className="mt-2 leading-7 text-gray-600">{section.intro}</p>
                <p className="mt-1 text-sm font-bold text-primary-600">{items.length} منتجات</p>
              </div>

              {showPreparation ? (
                <div className="mb-6 rounded-brand border border-primary-200 bg-primary-50 p-4 text-sm leading-7 text-primary-900">
                  <strong className="font-bold">طريقة التحضير: </strong>
                  {DREYYOO_PREPARATION}
                </div>
              ) : null}

              {items.length === 0 ? (
                <p className="rounded-brand border border-dashed border-black/10 bg-white p-8 text-center text-sm text-gray-500">
                  لا توجد منتجات متاحة في هذا القسم حالياً.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {items.map((item) => (
                    <ProductCard key={item.id} item={item} />
                  ))}
                </div>
              )}
            </section>
          )
        })}

        {isDreyyoo ? (
          <section data-section="cta" className="mt-16 rounded-brand bg-primary-900 p-8 text-center text-white sm:p-12">
            <h2 className="text-3xl font-bold">برامج وباكدجات DrEyYoO</h2>
            <p className="mx-auto mt-3 max-w-2xl leading-8 text-primary-100">
              برامج متابعة أونلاين وباكدجات تركيبات جاهزة، مع كروت استخدام ونصائح تناسب
              احتياجك.
            </p>
            <Link
              href="/packages/"
              className="mt-6 inline-flex rounded-brand bg-accent-500 px-6 py-3 text-sm font-bold text-primary-950 transition-colors hover:bg-accent-400"
            >
              استكشفي الباكدجات والبرامج
            </Link>
          </section>
        ) : (
          /* دعوة للباكدجات */
          <section data-section="cta" className="mt-16 rounded-brand bg-primary-900 p-8 text-center text-white sm:p-12">
            <EditableText
              page="products"
              field="packagesCtaTitle"
              as="h2"
              className="text-3xl font-bold"
              fallback="محتارة من أين تبدئين؟"
            />
            <p className="mx-auto mt-3 max-w-2xl leading-8 text-primary-100">
              باكدجات مِيرَاد تجمع لك المنتجات الأساسية في مجموعة واحدة، مع كروت استخدام
              ومتابعة، وبعضها يشمل شحناً مجانياً وهدية من اختيارك.
            </p>
            <Link
              href="/packages/"
              className="mt-6 inline-flex rounded-brand bg-accent-500 px-6 py-3 text-sm font-bold text-primary-950 transition-colors hover:bg-accent-400"
            >
              استكشفي الباكدجات
            </Link>
          </section>
        )}
      </div>
    </main>
  )
}
