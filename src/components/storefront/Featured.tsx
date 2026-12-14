"use client"

import type { MiradItem } from "@/lib/catalog/mirad"
import { useEffectiveCatalog } from "@/lib/catalog/store"
import { BRANDS } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"
import { ProductCard } from "./ProductCard"
import { PackageCard } from "./PackageCard"

export function Featured({
  products,
  packages,
}: {
  products: MiradItem[]
  packages: MiradItem[]
}) {
  const { products: liveProducts, packages: livePackages, ready } = useEffectiveCatalog()
  const { brand } = useActiveBrand()
  const isDreyyoo = brand === "dreyyoo"
  const brandName = BRANDS[brand ?? "mirad"].nameAr

  const productList = (ready
    ? liveProducts.filter((item) => item.is_featured)
    : products
  ).filter((item) => item.availability !== "hidden")

  const packageList = (ready ? livePackages : packages).filter(
    (item) => item.availability !== "hidden",
  )

  const sections = isDreyyoo
    ? [
        { id: "herbal-blends", title: "المشروبات العشبية - تركيباتنا" },
        { id: "single-herbs", title: "أعشاب مفردة - على طريقتك" },
        { id: "care-snacks", title: "روتينك الخارجي" },
      ]
    : [
        { id: "hair", title: "العناية بالشعر" },
        { id: "skin", title: "العناية بالبشرة" },
        { id: "body", title: "العناية بالجسم" },
      ]

  return (
    <div className="arabic">
      {sections.map((section) =>
        productList.filter((p) => p.section === section.id).length > 0 ? (
          <section key={section.id} id={section.id} className="mb-14 scroll-mt-32">
            <div className="mb-5 flex items-end justify-between gap-4">
              <h2 className="text-2xl font-bold text-primary-950">{section.title}</h2>
              <a href={`/products/#${section.id}`} className="text-sm font-bold text-primary-600 hover:text-primary-800">
                عرض الكل
              </a>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {productList
                .filter((p) => p.section === section.id)
                .map((product) => (
                  <ProductCard key={product.id} item={product} />
                ))}
            </div>
          </section>
        ) : null,
      )}

      {packageList.length > 0 && (
        <section id="packages" className="scroll-mt-32">
          <div className="mb-5 flex items-end justify-between gap-4">
            <h2 className="text-2xl font-bold text-primary-950">باكدجات {brandName}</h2>
            <a href="/packages/" className="text-sm font-bold text-primary-600 hover:text-primary-800">
              عرض الكل
            </a>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {packageList.map((item) => (
              <PackageCard
                key={item.id}
                item={item}
                brandName={brandName}
                showQuickAdd={isDreyyoo}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
