"use client";
import PackageCard from "@/components/storefront/PackageCard"
import { useParams } from "next/navigation"
import { useEffect, useState } from "react"

export default function PackagesPage() {
  const { searchParams } = useParams()
  const selectedPackage = searchParams.get("pkg")

  const [packages, setPackages] = useState<any[]>([])
  const [loading] = useState(true)

  useEffect(() => {
    // Static seed data for Mirad packages
    const mockPackages = [
      {
        id: 1,
        name_ar: "باكدغة نينو",
        name_en: "Nino Packet",
        type: "package",
        price: 35.0,
        compare_at_price: 40.0,
        image_url: "/images/mirad/henna-small.jpg",
        is_available: true,
        stock_quantity: 200,
        weight: 0.1,
        metadata_json: JSON.stringify({
          contents: ["Henna powder 50g", "Applicator bottle", "Step-by-step guide"],
          free_shipping: false,
        }),
      },
      {
        id: 2,
        name_ar: "باكدغة الدلال",
        name_en: "Dalal Packet",
        type: "package",
        price: 45.0,
        compare_at_price: 50.0,
        image_url: "/images/mirad/henna-medium.jpg",
        is_available: true,
        stock_quantity: 150,
        weight: 0.15,
        metadata_json: JSON.stringify({
          contents: ["Premium henna 75g", "Essential oils", "Silk ribbon"],
          free_shipping: false,
        }),
      },
      {
        id: 3,
        name_ar: "باكدغة الفخامة",
        name_en: "Fakhama Packet",
        type: "package",
        price: 65.0,
        compare_at_price: 75.0,
        image_url: "/images/mirad/henna-large.jpg",
        is_available: true,
        stock_quantity: 80,
        weight: 0.25,
        metadata_json: JSON.stringify({
          contents: ["Gold-infused henna 100g", "Silk pouch", "Applicator set"],
          free_shipping: true,
        }),
      },
      {
        id: 4,
        name_ar: "باكدغة الملكة",
        name_en: "Al-Malika Packet",
        type: "package",
        price: 85.0,
        compare_at_price: 95.0,
        image_url: "/images/mirad/henna-xlarge.jpg",
        is_available: true,
        stock_quantity: 50,
        weight: 0.35,
        metadata_json: JSON.stringify({
          contents: ["Premium gold henna 150g", "Silk robe", "Applicator set", "Complimentary gift"],
          free_shipping: true,
        }),
      },
    ]

    setPackages(mockPackages)
  }, [])

  return (
    <main className="arabic">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-6 arabic">
          باكدجات مِيرَاد
        </h1>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {packages.map((pkg) => (
            <PackageCard
              key={pkg.id}
              package={pkg}
              onDetailClick={(id) => {
                // Navigate to package detail
                window.location.href = `/packages/${id}`
              }}
              onNotifyClick={(id) => {
                // Handle notify
                console.log("Notify package:", id)
              }}
            />
          ))}
        </div>

        {/* Package filters / details below */}
        {loading ? (
          <p className="arabic">جاري التحميل...</p>
        ) : (
          <>
            {/* Highlight free shipping packages */}
            <section className="mt-8">
              <h2 className="text-xl font-bold mb-4 arabic">
                باكدجات مع شحن مجاني
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {packages
                  .filter((p) => p.metadata_json && JSON.parse(p.metadata_json).free_shipping)
                  .map((pkg) => (
                    <PackageCard
                      key={pkg.id}
                      package={pkg}
                      onDetailClick={(id) => {
                        window.location.href = `/packages/${id}`
                      }}
                    />
                  ))}
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  )
}