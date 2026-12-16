"use client"

import Link from "next/link"
import { PackageCard } from "@/components/storefront/PackageCard"
import { EditableText } from "@/components/storefront/EditableText"
import { SectionBanner } from "@/components/storefront/SectionBanner"
import { useEffectiveCatalog } from "@/lib/catalog/store"
import { DREYYOO_PROGRAM_START } from "@/lib/catalog/dreyyoo"
import { useActiveBrand } from "@/lib/brand/use-brand"
import { ProductVsPackage } from "@/components/storefront/ProductVsPackage"

export function PackagesView() {
  const { packages } = useEffectiveCatalog()
  const { brand } = useActiveBrand()
  const isDreyyoo = brand === "dreyyoo"
  const visible = packages.filter((item) => item.availability !== "hidden")
  const regular = visible.filter((item) => item.section !== "online-programs")
  const programs = visible.filter((item) => item.section === "online-programs")

  const grid = (items: typeof visible) => (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <PackageCard key={item.id} item={item} brandName="DrEyYoO" showQuickAdd />
      ))}
    </div>
  )

  return (
    <main className="arabic pb-16">
      <section data-section="packages-hero" className="bg-primary-950 py-14 text-white">
        <div className="mx-auto max-w-7xl px-4">
          <p className="text-sm font-bold text-accent-300">مجموعات جاهزة</p>
          <EditableText
            page="packages"
            field="heading"
            as="h1"
            className="mt-2 text-4xl font-bold"
            fallback="باكدجات مِيرَاد"
          />
          <EditableText
            page="packages"
            field="intro"
            as="p"
            className="mt-4 max-w-2xl leading-8 text-primary-100"
            fallback="مجموعات مستقلة عن المنتجات الفردية، كل واحدة مصممة لمرحلة واحتياج مختلف. تشمل كروت استخدام ومتابعة، وبعضها يضيف شحناً مجانياً وخصماً وهدية."
            preserveLines
          />
          <div className="mt-6 flex flex-wrap gap-3 text-sm">
            <span className="rounded-full bg-primary-900 px-4 py-1.5 font-bold text-primary-100">هدايا مختارة</span>
            <span className="rounded-full bg-primary-900 px-4 py-1.5 font-bold text-primary-100">كروت استخدام</span>
            <span className="rounded-full bg-primary-900 px-4 py-1.5 font-bold text-primary-100">شحن مجاني لباكدجين</span>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4">
        <div className="pt-6 empty:hidden">
          <SectionBanner slot="packages" />
        </div>

        {isDreyyoo ? (
          <div className="space-y-14 pt-14">
            <section id="packages" data-section="packages" className="scroll-mt-32">
              <h2 className="mb-2 text-2xl font-bold text-primary-950">
                باكدجات موفرة - جربيهم كلهم
              </h2>
              <p className="mb-6 text-sm text-gray-600">
                مجموعات تركيبات جاهزة بأسعار أوفر، مع كروت استخدام ومتابعة.
              </p>
              {regular.length === 0 ? (
                <p className="rounded-brand border border-dashed border-black/10 bg-white p-8 text-center text-sm text-gray-500">
                  لا توجد باكدجات متاحة حالياً.
                </p>
              ) : (
                grid(regular)
              )}
            </section>

            <section id="online-programs" data-section="programs" className="scroll-mt-32">
              <h2 className="mb-2 text-2xl font-bold text-primary-950">
                برامج DrEyYoO - 4 أسابيع أونلاين
              </h2>
              <p className="mb-4 text-sm text-gray-600">
                مش أعشاب بس. برامج مصممة لجسمك ونمط حياتك، بمتابعة حقيقية.
              </p>
              <div className="mb-6 rounded-brand border border-accent-300 bg-accent-50 p-4 text-sm leading-7 text-primary-900">
                <strong className="font-bold">طريقة البدء: </strong>
                {DREYYOO_PROGRAM_START}
              </div>
              {programs.length === 0 ? (
                <p className="rounded-brand border border-dashed border-black/10 bg-white p-8 text-center text-sm text-gray-500">
                  لا توجد برامج متاحة حالياً.
                </p>
              ) : (
                grid(programs)
              )}
            </section>
          </div>
        ) : visible.length === 0 ? (
          <p className="mt-14 rounded-brand border border-dashed border-black/10 bg-white p-10 text-center text-sm text-gray-500">
            لا توجد باكدجات متاحة حالياً.
          </p>
        ) : (
          <div data-section="packages" className="grid grid-cols-1 gap-6 pt-14 sm:grid-cols-2 lg:grid-cols-4">
            {visible.map((item) => (
              <PackageCard key={item.id} item={item} />
            ))}
          </div>
        )}

        <ProductVsPackage />

        {isDreyyoo ? (
          <section data-section="cta" className="mt-14 rounded-brand bg-primary-900 p-8 text-center text-white sm:p-12">
            <h2 className="text-3xl font-bold">محتاجة مساعدة تختاري تركيبتك؟</h2>
            <p className="mx-auto mt-3 max-w-2xl leading-8 text-primary-100">
              تصفّحي المشروبات العشبية والتركيبات المتاحة، أو تواصلي معنا على واتساب
              ونرشّح لك الأنسب ليومك.
            </p>
            <Link
              href="/products/"
              className="mt-6 inline-flex rounded-brand bg-accent-500 px-6 py-3 text-sm font-bold text-primary-950 transition-colors hover:bg-accent-400"
            >
              تصفّحي المنتجات
            </Link>
          </section>
        ) : (
          <>
            <section data-section="packages-info" className="mt-14 grid gap-6 rounded-brand border border-black/5 bg-white p-6 shadow-sm sm:p-8 lg:grid-cols-3">
              <div>
                <h2 className="text-xl font-bold text-primary-950">ماذا يميز الباكدج؟</h2>
                <p className="mt-2 text-sm leading-7 text-gray-600">
                  بدلاً من شراء المنتجات منفردة، تحصلين على مجموعة متناسقة مع دليل استخدام
                  ونصائح متابعة، بسعر أوفر في أغلب الحالات.
                </p>
              </div>
              <div>
                <h3 className="font-bold text-primary-900">كروت الاستخدام والمتابعة</h3>
                <p className="mt-2 text-sm leading-7 text-gray-600">
                  خطوات واضحة لكل منتج، وترتيب أسبوعي يساعدك على الالتزام دون حيرة.
                </p>
              </div>
              <div>
                <h3 className="font-bold text-primary-900">شحن مجاني وهدايا</h3>
                <p className="mt-2 text-sm leading-7 text-gray-600">
                  باكدج الفخامة والملكة يشملان شحناً مجانياً لأي مكان في مصر، وكارت خصم 10%
                  على الطلب القادم، وهدية من اختيارك.
                </p>
              </div>
            </section>

            <section data-section="cta" className="mt-10 rounded-brand bg-primary-900 p-8 text-center text-white sm:p-12">
              <EditableText
                page="packages"
                field="productsCtaTitle"
                as="h2"
                className="text-3xl font-bold"
                fallback="تفضّلين الشراء الفردي؟"
              />
              <p className="mx-auto mt-3 max-w-2xl leading-8 text-primary-100">
                كل منتجات مِيرَاد متاحة أيضاً بشكل فردي بأوزان وأحجام مختلفة، حتى تختاري
                ما يناسب روتينك بالضبط.
              </p>
              <Link
                href="/products/"
                className="mt-6 inline-flex rounded-brand bg-accent-500 px-6 py-3 text-sm font-bold text-primary-950 transition-colors hover:bg-accent-400"
              >
                تصفّحي المنتجات الفردية
              </Link>
            </section>
          </>
        )}
      </div>
    </main>
  )
}
