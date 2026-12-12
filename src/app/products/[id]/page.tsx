"use client";
import ProductCard from "@/components/storefront/ProductCard"
import { useParams } from "next/navigation"
import { useEffect, useState } from "react"

interface ProductDetailProps {
  id: string
}

export default function ProductDetailPage() {
  const { searchParams } = useParams()
  const itemId = searchParams.get("id") || "1"

  const [product, setProduct] = useState<any>(null)
  const [reviews, setReviews] = useState<ReviewItem[]>([])
  const [loading, setLoading] = useState(true)

  // Fetch product data from static data or API
  useEffect(() => {
    // In static export, we'll use the seed data
    // For now, fetch mock data
    const mockProduct: any = {
      id: 1,
      name_ar: "باكدغة الحنا الكبيرة",
      name_en: "Large Henna Packet",
      type: "package",
      price: 45.0,
      compare_at_price: 50.0,
      image_url: "/images/mirad/henna-large.jpg",
      is_available: true,
      stock_quantity: 100,
      weight: 0.25,
      metadata_json: JSON.stringify({
        ingredients: ["henna", "lemon", "essential oils"],
        usage: "hands_feet",
        free_shipping: true,
      }),
    }

    setProduct(mockProduct)
    setReviews([
      {
        id: 1,
        rating: 5,
        title_ar: "باكدغة ممتازة",
        title_en: "Excellent Packet",
        comment_ar: "باكدغة حنا رائعة وكانت نتيجة رائعة",
        comment_en: "Excellent henna packet with great results",
        created_at: new Date().toISOString(),
        user_name: "عميلة Satisfied",
      },
    ])
    setLoading(false)
  }, [itemId])

  if (loading || !product) {
    return (
      <main className="arabic">
        <div className="min-h-screen flex items-center justify-center">
          <p className="text-arabic">جاري تحميل تفاصيل المنتج...</p>
        </div>
      </main>
    )
  }

  return (
    <main className="arabic">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Product Image Gallery */}
        <div className="mb-8 rounded-lg overflow-hidden border">
          {product.image_url && (
            <img
              src={product.image_url}
              alt={product.name_ar}
              className="w-full h-64 object-cover"
            />
          )}
        </div>

        {/* Product Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left: Info */}
          <div>
            <h1 className="text-3xl font-bold mb-4 arabic">
              {product.name_ar}
            </h1>

            {/* Price */}
            <div className="mb-4">
              <span className="text-3xl font-bold text-gray-900">
                {product.price} ر.س
              </span>
              {product.compare_at_price && product.compare_at_price > product.price && (
                <span className="text-lg line-through text-gray-500 ml-2">
                  {product.compare_at_price} ر.س
                </span>
              )}
            </div>

            {/* Availability */}
            <div className="mb-4">
              {product.is_available && product.stock_quantity > 0 ? (
                <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded">
                  متوفر
                </span>
              ) : product.is_available === false || product.stock_quantity <= 0 ? (
                <span className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded">
                  نفذت الكمية
                </span>
              ) : (
                <span className="bg-gray-200 text-gray-600 text-xs px-2 py-1 rounded">
                  مخفي
                </span>
              )}
            </div>

            {/* Weight */}
            {product.weight !== null && (
              <p className="text-sm text-gray-500 mb-3 arabic">
                الوزن: {product.weight} kg
              </p>
            )}

            {/* Components & Usage */}
            {product.metadata_json && (
              <div>
                <h3 className="font-medium mb-2 arabic">
                  المكونات وطريقة الاستخدام
                </h3>
                <p className="text-gray-600 line-clamp-3">
                  {((() => {
                  const metadata = JSON.parse(product.metadata_json)
                  return metadata.usage ||
                  "طريقة الاستخدام: للحصول على أفضل النتائج،...")
                </p>
              </div>
            )}

            {/* Notify Me Button */}
            {!product.is_available || product.stock_quantity <= 0 ? (
              <button
                className="w-full bg-yellow-100 text-yellow-800 px-4 py-2 rounded text-sm hover:bg-yellow-200 transition-colors mt-3"
                aria-label="Notify when available"
              >
                أعلمني عند التوفر
              </button>
            ) : (
              <button
                className="w-full bg-primary-600 text-white px-4 py-2 rounded text-sm hover:bg-primary-500 transition-colors mt-3"
                aria-label="Notify when available"
              >
                أعلمني عند التوفر
              </button>
            )}

            {/* Details Link */}
            <a
              href="/products"
              className="mt-2 text-sm text-primary-600 hover-underline arabic"
            >
              العودة للكتالوج
            </a>
          </div>

          {/* Right: Reviews and actions */}
          <div>
            <h2 className="font-bold text-xl mb-4 arabic">
              تقييمات العملاء
            </h2>
            <Reviews
              itemId={Number(itemId)}
              reviews={reviews}
              onSubmit={(rating, comment, name) => {
                // Handle review submission
                console.log("Review submitted:", { rating, comment, name })
              }}
            />
          </div>
        </div>
      </div>
    </main>
  )
}