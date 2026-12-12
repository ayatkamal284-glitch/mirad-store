import { useState, useEffect } from "react"
import { hasPermission } from "../../../lib/auth/auth"
import { ProductForm } from "./product-form"

// Demo catalog data — would come from DB in production
const demoCatalog = [
  {
    id: 1,
    name_ar: "باكدغة الحنا الكبيرة",
    name_en: "Large Henna Packet",
    type: "package",
    price: 45,
    compare_at_price: 50,
    sku: "HENNA-LARGE-001",
    stock_quantity: 100,
    is_available: true,
    is_featured: true,
    weight: 0.25,
    metadata_json: JSON.stringify({
      ingredients: ["henna", "lemon", "essential oils"],
      usage: "hands_feet",
      free_shipping: true,
    }),
    brand_id: "mirad",
  },
  {
    id: 2,
    name_ar: "باكدغة الحنا الصغيرة",
    name_en: "Small Henna Packet",
    type: "product",
    price: 25,
    compare_at_price: null,
    sku: "HENNA-SMALL-001",
    stock_quantity: 200,
    is_available: true,
    is_featured: false,
    weight: 0.1,
    metadata_json: JSON.stringify({
      ingredients: ["henna", "lemon"],
      usage: "hands",
    }),
    brand_id: "mirad",
  },
  {
    id: 3,
    name_ar: "باكدغة الدلال",
    name_en: "Dalal Packet",
    type: "package",
    price: 45,
    compare_at_price: 50,
    sku: "PACKAGE-DALAL-001",
    stock_quantity: 150,
    is_available: true,
    is_featured: false,
    weight: 0.15,
    metadata_json: JSON.stringify({
      contents: ["Premium henna 75g", "Essential oils", "Silk ribbon"],
      free_shipping: false,
    }),
    brand_id: "mirad",
  },
]

export default function AdminCatalogPage() {
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [catalog, setCatalog] = useState<any[]>([])

  // Check auth
  useEffect(() => {
    const currentUser = getCurrentUser()
    setUser(currentUser)

    if (!currentUser) {
      // No user — handled by AuthGuard
    }

    // Load catalog data
    setTimeout(() => {
      setCatalog(demoCatalog)
      setLoading(false)
    }, 500)
  }, [])

  // Moderator restriction — moderator cannot access catalog management
  if (user?.role === "moderator" && !hasPermission(user, view_dashboard)) {
    return (
      <div className="arabic min-h-screen flex items-center justify-center px-4 pb-12">
        <p className="text-xl text-gray-600">
          لا تمتلك صلاحية الوصول إلى إدارة الكتالوج
        </p>
        <a href="/admin" className="mt-4 text-primary-600 hover-underline arabic">
          العودة للوحة التحكم
        </a>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="arabic min-h-screen flex items-center justify-center px-4 pb-12">
        <p className="text-xl text-gray-600">
          يرجى تسجيل الدخول للوصول إلى إدارة الكتالوج
        </p>
        <a href="/admin/login" className="mt-4 text-primary-600 hover-underline arabic">
          تسجيل الدخول
        </a>
      </div>
    )
  }

  // Super Admin only check
  const isSuperAdmin = user?.role === "super_admin"

  if (!isSuperAdmin && !hasPermission(user, manage_admins)) {
    return (
      <div className="arabic text-center p-8">
        <h2 className="text-2xl font-bold text-red-600 arabic">
          وصول غير مصرح
        </h2>
        <p className="text-gray-600 arabic mb-4">
          لديك صلاحية المشرف فقط، لا يمكنك الوصول لإدارة الكتالوج
        </p>
        <a href="/admin" className="mt-4 text-primary-600 hover-underline arabic">
          العودة للوحة التحكم
        </a>
      </div>
    )
  }

  // Handle form submission
  const handleSave = (product: any) => {
    if (editingId) {
      // Update existing
      setCatalog((prev) =>
        prev.map((item) => (item.id === editingId ? product : item))
      )
      setEditingId(null)
    } else {
      // Add new
      const newItem = { id: Date.now(), ...product }
      setCatalog([newItem, ...catalog])
    }
  }

  // Handle delete
  const handleDelete = (id: number) => {
    setCatalog(catalog.filter((item) => item.id !== id))
  }

  // Handle start editing
  const handleEdit = (id: number) => {
    setEditingId(id)
    // In a full app, would auto-populate form with item data
  }

  return (
    <main className="arabic">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <header className="mb-6 arabic">
          <h1 className="text-2xl font-bold arabic">
            إدارة الكتالوج
          </h1>
          <p className="text-sm text-gray-500 arabic">
            أضف، عدل، واحذف المنتجات والباكدجات من الكتالوج
          </p>
        </header>

        {/* Action button */}
        {isSuperAdmin && (
          <div className="mb-4">
            <button
              onClick={() => setEditingId(null)}
              className="bg-primary-600 text-white px-4 py-2 rounded text-sm hover:bg-primary-500 transition-colors"
            >
              添加 novo produto
            </button>
          </div>
        )}

        {/* Catalog table */}
        <div className="overflow-x-auto">
          <table className="w-full arabic border rounded-lg overflow-hidden">
            <thead>
              <tr className="border-b bg-gray-100">
                <th className="p-3 arabic">اسم prodotto</th>
                <th className="p-3 arabic">النوع</th>
                <th className="p-3 arabic">السعر</th>
                <th className="p-3 arabic">الحالة</th>
                <th className="p-3 arabic">مميز</th>
                <th className="p-3 arabic">الإجراءات</th>
              </tr>
            </thead>
              <tbody>
                {catalog.map((item) => (
                  <tr key={item.id} className="border-b hover:bg-gray-50">
                    <td className="p-3 arabic font-medium">{item.name_ar}</td>
                    <td className="p-3 arabic">
                      {item.type === 'package' ? 'باقة' : 'Produto'}
                    </td>
                    <td className="p-3 arabic font-bold">
                      {item.price} ر.س
                    </td>
                    <td className="p-3 arabic">
                      {item.is_available === true
                        ? <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded">متوفر</span>
                        : item.is_available === false
                          ? <span className="bg-red-100 text-red-800 text-xs px-2 py-1rounded">نفذت الكمية</span>
                          : <span className="bg-gray-200 text-gray-600 text-xs px-2 py-1rounded">مخفي</span>
                      }
                    </td>
                    <td className="p-3 arabic">
                      {item.is_featured ? <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1rounded">نعم</span> : 'لا'}
                    </td>
                    <td className="p-3 arabic">
                      {isSuperAdmin ? (
                        <>
                          <button
                            onClick={() => handleEdit(item.id)}
                            className="text-sm text-primary-600 hover-underline"
                            aria-label="Edit product"
                          >
                            تعديل
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="text-sm text-red-600 hover-underline ml-2"
                            aria-label="Delete product"
                          >
                            حذف
                          </button>
                        </>
                      ) : (
                        '<span className="text-sm text-gray-400">محدود</span>'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </table>
        </div>

        {/* Edit form sidebar (when editing) */}
        {editingId && isSuperAdmin && (
          <div className="mt-8 p-4 border rounded-lg bg-blue-50">
            <h3 className="font-bold mb-4 arabic">تعديل prodotto</h3>
            <ProductForm
              onSave={(product) => {
                // Update the item in catalog
                setCatalog((prev) =>
                  prev.map((item) => (item.id === editingId ? { ...item, ...product } : item))
                )
                setEditingId(null)
              }}
              onCancel={() => setEditingId(null)}
              initialData={catalog.find((item) => item.id === editingId)}
            />
          </div>
        )}
      </div>
    </main>
  )
}