/**
 * Featured Products & Packages Component
 * Displays featured products and packages grid with clear separation
 * Filters: hair, skin, body sections
 * RTL compatible
 */

interface ProductCardProps {
  id: number
  name_ar: string
  name_en: string | null
  type: 'product' | 'package'
  price: number
  compare_at_price: number | null
  image_url: string | null
  is_available: boolean
  stock_quantity: number
  weight: number | null
  metadata_json: string | null
}

interface FeaturedProps {
  products: ProductCardProps[]
  packages: ProductCardProps[]
}

export const Featured: React.FC<FeaturedProps> = ({ products, packages }) => {
  // Separate products by section from metadata
  const getSection = (item: ProductCardProps): string => {
    if (item.metadata_json) {
      try {
        const meta = JSON.parse(item.metadata_json)
        return meta.usage || 'body'
      } catch {
        return 'body'
      }
    }
    return 'body'
  }

  // Group products by section
  const hairProducts = products.filter((p) => getSection(p) === 'hair')
  const skinProducts = products.filter((p) => getSection(p) === 'skin')
  const bodyProducts = products.filter((p) => getSection(p) === 'body')

  return (
    <div className="arabic">
      {/* Hair Section */}
      {hairProducts.length > 0 && (
        <section className="mb-12">
          <h2 className="text-xl font-bold text-gray-800 mb-4 arabic">
            منتجات الشعر
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {hairProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Skin Section */}
      {skinProducts.length > 0 && (
        <section className="mb-12">
          <h2 className="text-xl font-bold text-gray-800 mb-4 arabic">
            منتجات البشرة
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {skinProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Body Section */}
      {bodyProducts.length > 0 && (
        <section className="mb-12">
          <h2 className="text-xl font-bold text-gray-800 mb-4 arabic">
            منتجات الجسم
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {bodyProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Packages Section */}
      {packages.length > 0 && (
        <section className="mb-12">
          <h2 className="text-xl font-bold text-gray-800 mb-4 arabic">
            باكدجات مميزة
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {packages.map((packageItem) => (
              <PackageCard key={packageItem.id} package={packageItem} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}