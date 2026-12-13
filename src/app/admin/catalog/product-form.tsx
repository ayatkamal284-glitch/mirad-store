"use client"

import { useState } from "react"

interface ProductFormProps {
  onSave: (product: any) => void
  initialData?: any
  onCancel: () => void
}

export const ProductForm: React.FC<ProductFormProps> = ({ onSave, initialData, onCancel }) => {
  const [form, setForm] = useState({
    name_ar: initialData?.name_ar || '',
    name_en: initialData?.name_en || '',
    description_ar: initialData?.description_ar || '',
    description_en: initialData?.description_en || '',
    type: initialData?.type || 'product', // 'product' | 'package'
    price: initialData?.price ?? 0,
    compare_at_price: initialData?.compare_at_price ?? null,
    sku: initialData?.sku || '',
    stock_quantity: initialData?.stock_quantity ?? 0,
    is_available: initialData?.is_available ?? true,
    is_featured: initialData?.is_featured ?? false,
    weight: initialData?.weight ?? null,
    metadata_json: initialData?.metadata_json || '',
    brand_id: initialData?.brand_id ?? 'mirad',
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setForm({ ...form, [name]: value })
  }

  const handleCheckbox = (name: string, checked: boolean) => {
    setForm({ ...form, [name]: checked })
  }

  return (
    <div className="arabic p-6 border rounded-lg">
      <h2 className="text-xl font-bold mb-6 arabic">
        {initialData ? 'تعديل prodotto' : 'إضافة novo prodotto'}
      </h2>

      <form className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
              الاسم العربي
            </label>
            <input
              type="text"
              name="name_ar"
              value={form.name_ar}
              onChange={handleChange}
              className="w-full px-3 py-2 border rounded text-arabic"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
              الاسم الإنجليزي (اختياري)
            </label>
            <input
              type="text"
              name="name_en"
              value={form.name_en}
              onChange={handleChange}
              className="w-full px-3 py-2 border rounded text-arabic"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
              النوع
            </label>
            <div className="space-y-2">
              <label className="flex items-center cursor-pointer select-none">
                <input
                  type="radio"
                  name="type"
                  value="product"
                  checked={form.type === 'product'}
                  onChange={() => setForm({ ...form, type: 'product' })}
                  className="w-4 h-4 rounded border-gray-500 focus:ring-primary-600"
                />
                produto
              </label>
              <label className="flex items-center cursor-pointer select-none">
                <input
                  type="radio"
                  name="type"
                  value="package"
                  checked={form.type === 'package'}
                  onChange={() => setForm({ ...form, type: 'package' })}
                  className="w-4 h-4 rounded border-gray-500 focus:ring-primary-600"
                />
                باقة
              </label>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
              السعر (ريال)
            </label>
            <input
              type="number"
              name="price"
              value={form.price}
              onChange={handleChange}
              className="w-full px-3 py-2 border rounded text-arabic"
              min="0"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
              السعر قبل الخصم (اختياري)
            </label>
            <input
              type="number"
              name="compare_at_price"
              value={form.compare_at_price ?? ''}
              onChange={handleChange}
              className="w-full px-3 py-2 border rounded text-arabic"
              min="0"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
              SKU (اختياري)
            </label>
            <input
              type="text"
              name="sku"
              value={form.sku}
              onChange={handleChange}
              className="w-full px-3 py-2 border rounded text-arabic"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
              الكمية المتوفرة
            </label>
            <input
              type="number"
              name="stock_quantity"
              value={form.stock_quantity}
              onChange={handleChange}
              className="w-full px-3 py-2 border rounded text-arabic"
              min="0"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
              الوزن (كغ، اختياري)
            </label>
            <input
              type="number"
              name="weight"
              value={form.weight ?? ''}
              onChange={handleChange}
              className="w-full px-3 py-2 border rounded text-arabic"
              step="0.01"
            />
            <p className="text-xs text-gray-500 arabic mt-1">
              يترك فارغًا إذا لم يكن معمولًا بالوزن
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
              المكونات وطريقة الاستخدام (JSON، اختياري)
            </label>
            <textarea
              name="metadata_json"
              value={form.metadata_json}
              onChange={handleChange}
              className="w-full px-3 py-2 border rounded h-24 text-arabic"
              placeholder='{"ingredients": ["henna", "lemon"], "usage": "hands"}'
              rows={3}
            ></textarea>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
              الحالة
            </label>
            <div className="space-y-2">
              <label className="flex items-center cursor-pointer select-none">
                <input
                  type="radio"
                  name="availability"
                  value="available"
                  checked={form.is_available === true}
                  onChange={() => setForm({ ...form, is_available: true })}
                  className="w-4 h-4 rounded border-gray-500 focus:ring-primary-600"
                />
                متوفر
              </label>
              <label className="flex items-center cursor-pointer select-none">
                <input
                  type="radio"
                  name="availability"
                  value="out_of_stock"
                  checked={form.is_available === false}
                  onChange={() => setForm({ ...form, is_available: false })}
                  className="w-4 h-4 rounded border-gray-500 focus:ring-primary-600"
                />
                نفذت الكمية
              </label>
              <label className="flex items-center cursor-pointer select-none">
                <input
                  type="radio"
                  name="availability"
                  value="hidden"
                  checked={form.is_available === 'hidden'}
                  onChange={() => setForm({ ...form, is_available: 'hidden' })}
                  className="w-4 h-4 rounded border-gray-500 focus:ring-primary-600"
                />
                مخفي
              </label>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
              مميز على الصفحة الرئيسية
            </label>
            <label className="flex items-center cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={() => setForm({ ...form, is_featured: !form.is_featured })}
                className="w-4 h-4 rounded border-gray-500 focus:ring-primary-600"
              />
            </label>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
            brand_id (معزول تلقائيًا إلى mirad)
            <br />
            <span className="text-xs text-gray-500 arabic">
              يُملأ تلقائيًا ولا يُعدل يدويًا إلا للإدارة المتقدمة
            </span>
          </label>
          <input
            type="hidden"
            name="brand_id"
            value={form.brand_id}
            className="w-full px-3 py-2 border rounded text-arabic"
          />
        </div>

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 bg-gray-200 text-gray-700 px-4 py-2 rounded text-sm hover:bg-gray-300 transition-colors"
          >
            إلغاء
          </button>
          <button
            type="submit"
            onClick={() => onSave(form)}
            className="flex-1 bg-primary-600 text-white px-4 py-2 rounded text-sm hover:bg-primary-500 transition-colors"
          >
            حفظ
          </button>
        </div>
      </form>
    </div>
  )
}