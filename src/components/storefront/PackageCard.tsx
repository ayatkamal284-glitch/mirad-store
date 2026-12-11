/**
 * Package Card Component
 * Displays a package with free shipping badge and contents highlight
 * RTL compatible
 */

interface PackageCardProps {
  id: number
  name_ar: string
  name_en: string | null
  price: number
  compare_at_price: number | null
  image_url: string | null
  is_available: boolean
  stock_quantity: number
  weight: number | null
  metadata_json: string | null
  onDetailClick?: (id: number) => void
  onNotifyClick?: (id: number) => void
}

export const PackageCard: React.FC<PackageCardProps> = ({
  id,
  name_ar,
  name_en,
  price,
  compare_at_price,
  image_url,
  is_available,
  stock_quantity,
  weight,
  metadata_json,
  onDetailClick,
  onNotifyClick,
}) => {
  const isPackage = true
  const hasFreeShipping = metadata_json
    ? JSON.parse(metadata_json).includes('شحن مجاني')
    : false

  const handleDetail = () => {
    onDetailClick?.(id)
  }

  const handleNotify = () => {
    onNotifyClick?.(id)
  }

  return (
    <div className="arabic border rounded-lg overflow-hidden hover:shadow-lg transition-shadow duration-300">
      {/* Image */}
      {image_url && (
        <img
          src={image_url}
          alt={name_ar}
          className="w-full h-48 object-cover"
        />
      )}

      {/* Content */}
      <div className="p-4">
        <h3 className="font-bold text-lg mb-2 line-clamp-2">
          {name_ar}
        </h3>

        {/* Price */}
        <div className="mt-2 flex items-baseline gap-1">
          <span className="text-2xl font-bold text-gray-900">
            {price} ر.س
          </span>
          {compare_at_price && compare_at_price > price && (
            <span className="text-sm line-through text-gray-500">
              {compare_at_price} ر.س
            </span>
          )}
        </div>

        {/* Free shipping badge */}
        {hasFreeShipping && (
          <div className="mt-2 px-3 py-1 bg-green-100 text-green-800 text-xs rounded inline-block">
            شحن مجاني
          </div>
        )}

        {/* Availability badge */}
        <div className="mt-2 flex items-center gap-2">
          {is_available && stock_quantity > 0 ? (
            <span className="text-green-700">
              {stock_quantity > 0 ? 'متوفر' : ''}
              {weight !== null && `{weight} kg`}
            </span>
          ) : (
            <span className="text-red-700">
              {stock_quantity <= 0 ? 'نفذت الكمية' : 'مخفي'}
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="mt-3 flex gap-2">
          {is_available && (
            <button
              onClick={handleDetail}
              className="flex-1 bg-primary-600 text-white px-3 py-1 rounded text-sm hover:bg-primary-500 transition-colors"
              aria-label="View details"
            >
              تفاصيل
            </button>
          )}
          {is_available && stock_quantity <= 3 && (
            <button
              onClick={handleNotify}
              className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded text-sm hover:bg-yellow-200 transition-colors"
              aria-label="Notify when available"
            >
              أعلمني عند التوفر
            </button>
          )}
          {!is_available && (
            <span className="text-sm text-gray-500">
              {stock_quantity <= 0 ? 'نفذت الكمية' : 'مخفي مؤقتاً'}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}