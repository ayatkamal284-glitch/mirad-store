"use client"

import type { MiradItem } from "@/lib/catalog/mirad"
import { useEffectiveCatalog } from "@/lib/catalog/store"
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

  const productList = (ready
    ? liveProducts.filter((item) => item.is_featured)
    : products
  ).filter((item) => item.availability !== "hidden")

  const packageList = (ready ? livePackages : packages).filter(
    (item) => item.availability !== "hidden",
  )

  const sections = [
    { id: "hair", title: "العناية بالشعر", items: productList.filter((p) => p.section === "hair") },
    { id: "skin", title: "العناية بالبشرة", items: productList.filter((p) => p.section === "skin") },
    { id: "body", title: "العناية بالجسم", items: productList.filter((p) => p.section === "body") },
  ]

  return (
    <div className="arabic">
      {sections.map((section) =>
        section.items.length > 0 ? (
          <section key={section.id} id={section.id} className="mb-14 scroll-mt-32">
            <div className="mb-5 flex items-end justify-between gap-4">
              <h2 className="text-2xl font-bold text-primary-950">{section.title}</h2>
              <a href={`/products/#${section.id}`} className="text-sm font-bold text-primary-600 hover:text-primary-800">
                عرض الكل
              </a>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {section.items.map((product) => (
                <ProductCard key={product.id} item={product} />
              ))}
            </div>
          </section>
        ) : null,
      )}

      {packageList.length > 0 && (
        <section id="packages" className="scroll-mt-32">
          <div className="mb-5 flex items-end justify-between gap-4">
            <h2 className="text-2xl font-bold text-primary-950">باكدجات مِيرَاد</h2>
            <a href="/packages/" className="text-sm font-bold text-primary-600 hover:text-primary-800">
              عرض الكل
            </a>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {packageList.map((item) => (
              <PackageCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
