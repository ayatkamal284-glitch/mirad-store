/**
 * Section Banner Manager Component
 * Manages section banners with 1-10 images max
 * Automatic carousel/slider with configurable duration
 * RTL compatible
 */

interface BannerItem {
  id: number
  image_url: string
  link_url: string | null
  carousel_duration: number // in seconds
  sort_order: number
}

interface BannerManagerProps {
  banners: BannerItem[]
  onAdd: () => void
  onEdit: (id: number) => void
  onDelete: (id: number) => void
  onDurationChange: (id: number, duration: number) => void
}

export const BannerManager: React.FC<BannerManagerProps> = ({
  banners,
  onAdd,
  onEdit,
  onDelete,
  onDurationChange,
}) => {
  const [newImage, setNewImage] = useState<string>("")
  const [editingBanner, setEditingBanner] = useState<number | null>(null)
  const [newDuration, setNewDuration] = useState(5000) // default 5 seconds

  // Add new banner
  const handleAddBanner = () => {
    if (banners.length >= 10) {
      alert("يمكنك إضافة أقصى 10 بانرات فقط")
      return
    }
    const newBanner: BannerItem = {
      id: Date.now(),
      image_url: newImage || "/placeholder-banner.jpg",
      link_url: "",
      carousel_duration: newDuration,
      sort_order: banners.length,
    }
    onAdd(newBanner)
    setNewImage("")
  }

  // Edit banner
  const handleEditBanner = (id: number) => {
    const banner = banners.find((b) => b.id === id)
    if (banner) {
      setEditingBanner(id)
      setNewImage(banner.image_url)
      setNewDuration(banner.carousel_duration)
    }
  }

  // Delete banner
  const handleDeleteBanner = (id: number) => {
    onDelete(id)
  }

  // Duration change handler
  const handleDurationChange = (id: number, event: React.ChangeEvent<HTMLInputElement>) => {
    const value = Number(event.target.value)
    onDurationChange(id, value)
  }

  return (
    <div className="arabic">
      {/* Add Banner Form */}
      <div className="mb-6 p-4 border rounded-lg bg-gray-50">
        <h3 className="font-medium mb-3 arabic">إضافة بانر جديد</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
              رابط الصورة (URL)
            </label>
            <input
              type="text"
              value={newImage}
              onChange={(e) => setNewImage(e.target.value)}
              className="w-full px-3 py-2 border rounded text-arabic"
              placeholder="https://example.com/banner1.jpg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
              مدة التقليب (ثوانٍ)
            </label>
            <input
              type="number"
              value={newDuration}
              onChange={(e) => setNewDuration(Number(e.target.value))}
              className="w-full px-3 py-2 border rounded text-arabic"
              min="1"
              max="30"
              placeholder="5"
            />
            <p className="text-xs text-gray-500 arabic mt-1">
              مدة التقليب بالثواني (1-30)
            </p>
          </div>
        </div>
        <button
          onClick={handleAddBanner}
          className="w-full bg-primary-600 text-white px-6 py-3 rounded text-sm mt-4 hover:bg-primary-500 transition-colors"
        >
          إضافة بانر
        </button>
      </div>

      {/* Banners List */}
      <div>
        <h2 className="text-xl font-bold mb-4 arabic">البانرات الحالية</h2>
        {banners.length === 0 ? (
          <p className="text-gray-500 arabic">
            لا توجد بانرات بعد. أضفbanner جديد من الأعلى.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full arabic border rounded-lg overflow-hidden">
              <thead>
                <tr className="border-b bg-gray-100">
                  <th className="p-3 arabic">صورة البانر</th>
                  <th className="p-3 arabic">الرابط</th>
                  <th className="p-3 arabic">مدة التقليب</th>
                  <th className="p-3 arabic">الإجراءات</th>
                </thead>
                <tbody>
                  {banners.map((banner) => (
                    <tr key={banner.id} className="border-b hover:bg-gray-50">
                      <td className="p-3 arabic">
                        <img
                          src={banner.image_url}
                          alt="Banner"
                          className="w-24 h-24 object-cover rounded"
                        />
                      </td>
                      <td className="p-3 arabic">
                        {banner.link_url || "لا يوجد رابط"}
                      </td>
                      <td className="p-3 arabic">
                        <input
                          type="number"
                          value={banner.carousel_duration}
                          onChange={(e) =>
                            onDurationChange(banner.id, Number(e.target.value))
                          }
                          className="w-full px-3 py-2 border rounded text-arabic"
                          min="1"
                          max="30"
                        />
                        ثانية
                      </td>
                      <td className="p-3 arabic">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEditBanner(banner.id)}
                            className="text-sm text-primary-600 hover-underline"
                            aria-label="Edit banner"
                          >
                            تعديل
                          </button>
                          <button
                            onClick={() => handleDeleteBanner(banner.id)}
                            className="text-sm text-red-600 hover-underline"
                            aria-label="Delete banner"
                          >
                            حذف
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Empty state */}
            {banners.length === 0 && (
              <p className="text-center text-gray-500 arabic pb-8">
                لا توجد بانرات بعد. أضفbanner جديد من الأعلى لبدء العرض.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}