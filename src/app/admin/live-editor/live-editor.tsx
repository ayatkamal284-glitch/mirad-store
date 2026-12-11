import { useState, useEffect } from "react"
import { hasPermission } from "../../../lib/auth/auth"

// Content state type — mirrors what would be in DB/storage
type ContentState = {
  // Home page content
  home_banner_text: string
  home_section_products_title: string
  home_section_packages_title: string
  home_about_title: string
  home_contact_title: string
  home_policy_title: string

  // Product page content
  product_page_title: string
  product_page_no_reviews: string
  product_page_see_all_reviews: string

  // Package page content
  packages_page_title: string

  // About page content
  about_page_title: string
  about_mission: string
  about_values_title: string

  // Contact page content
  contact_page_title: string
  contact_whatsapp: string
  contact_instagram: string
  contact_facebook: string

  // Policy page content
  policy_shipping: string
  policy_return: string
  policy_faq: string
}

// Initial content — would be loaded from DB in production
const initialContent: ContentState = {
  // Home page
  home_banner_text: "تخفيضات خاصة - خصم حتى 30%",
  home_section_products_title: "منتجات مميزة",
  home_section_packages_title: "باكدجات مميزة",
  home_about_title: "حكاية مِيرَاد",
  home_contact_title: "تواصل معنا",
  home_policy_title: "سياسات",

  // Product page
  product_page_title: "تفاصيل المنتج",
  product_page_no_reviews: "لا توجد تقييمات بعد",
  product_page_see_all_reviews: "عرض جميع التقييمات",

  // Package page
  packages_page_title: "باكدجات مِيرَاد",

  // About page
  about_page_title: "حكاية مِيرَاد",
  about_mission: "مِيرَاد، اسم يعني 'المعطاء' و 'الضيافة'. نؤمن في متجر مِيرَاد بأن الجمال الحقيقي يأتي من المكونات الطبيعية والعناية الذاتية الواعية. تم إنشاؤنا لتقديم أجود أنواع الحنا والباكدجات والمنتجات الطبيعية التي تحترم طبيعة بشرتك و شعرك.",
  about_values_title: "قيمنا",

  // Contact page
  contact_page_title: "تواصل معنا",
  contact_whatsapp: "01107125799",
  contact_instagram: "https://instagram.com/mirad.store",
  contact_facebook: "https://facebook.com/mirad.store",

  // Policy page
  policy_shipping: "يتم الشحن خلال 2-5 أيام عمل للمحافظات mentioned. يمكن إرجاع المنتج خلال 7 أيام في حالته الأصلية.",
  policy_return: "يمكن إرجاع المنتج خلال 7 أيام في حالته الأصلية.",
  policy_faq: "أسئلة شائعة: كيف يمكنني الطلب؟ سياسة الشحن والاستبدال، الأسئلة الشائعة.",
}

// Live Editor state
interface LiveEditorState {
  isEditing: boolean
  currentPage: keyof ContentState
  showMobilePreview: boolean
  showDesktopPreview: boolean
  editedContent: ContentState
  isUnsavedChanges: boolean
}

// Initialize content from DB or initialContent
function useContentState(): [ContentState, (newContent: ContentState) => void] {
  const [content, setContent] = useState<ContentState>(initialContent)
  return [content, setContent]
}

// Live Editor Component
export default function LiveEditor() {
  const [editorState, setEditorState] = useState<LiveEditorState>(() => ({
    isEditing: false,
    currentPage: "home_banner_text",
    showMobilePreview: false,
    showDesktopPreview: false,
    editedContent: { ...initialContent },
    isUnsavedChanges: false,
  })

  const [content, setContent] = useContentState()

  // Track changes
  useEffect(() => {
    setEditorState((prev) => ({
      ...prev,
      isUnsavedChanges: JSON.stringify(prev.editedContent) !== JSON.stringify(content),
    }))
  }, [content])

  const handleSave = () => {
    // In production, would save to DB via API
    setEditorState((prev) => ({
      ...prev,
      isEditing: false,
      editedContent: { ...initialContent },
      isUnsavedChanges: false,
    }))
    setContent((prev) => ({ ...prev, ...editorState.editedContent }))
  }

  const handlePageChange = (page: keyof ContentState) => {
    setEditorState((prev) => ({ ...prev, currentPage: page }))
    setContent((prev) => ({ ...prev, [page]: initialContent[page] }))
  }

  const handleTogglePreview = (mode: "mobile" | "desktop") => {
    setEditorState((prev) => ({
      ...prev,
      [`show${mode.charAt(0).toUpperCase() + mode.slice(1)}Preview`]: !prev[`show${mode.charAt(0).toUpperCase() + mode.slice(1)}Preview`],
    }))
  }

  // Check permissions — only super_admin can access live editor
  const user = getCurrentUser()
  const isSuperAdmin = user?.role === "super_admin"

  if (!isSuperAdmin) {
    return null // Would redirect to login in real app
  }

  return (
    <div className="arabic min-h-screen bg-gray-50">
      {/* Editor Toolbar */}
      <div className="border-b bg-white shadow-sm pb-4">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between arabic">
          <div>
            <h2 className="text-xl font-bold arabic">
              Live Editor — Live Site Editor
            </h2>
            <p className="text-sm text-gray-500">
              المحرر المباشر لتعديل محتوى الموقع
            </p>
          </div>

          {/* Preview Toggles */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => handleTogglePreview("mobile")}
              className={`rounded border px-4 py-2 text-sm font-medium transition-colors ${editorState.showMobilePreview ? "bg-primary-100 text-primary-600" : "text-gray-500 hover:bg-primary-100"} ${!editorState.isEditing ? "disabled opacity-50" : ""}`}
              aria-label="معاينة الموبايل"
            >
              <svg
                className="h-5 w-5 mr-1"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M13 2L1 7h5v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7h5l-2 5-2-5H5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h3v2h9v-2h3a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2Hz" />
              </svg>
              mobile
            </button>

            <button
              onClick={() => handleTogglePreview("desktop")}
              className={`rounded border px-4 py-2 text-sm font-medium transition-colors ${editorState.showDesktopPreview ? "bg-primary-100 text-primary-600" : "text-gray-500 hover:bg-primary-100"} ${!editorState.isEditing ? "disabled opacity-50" : ""}`}
              aria-label="معاينة الكمبيوتر"
            >
              <svg
                className="h-5 w-5 mr-1"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <rect x="3" y="3" width="20" height="20" rx="2" ry="2" />
                <line x1="3" y1=9" x2="21" y2="9" />
                <line x1="7" y1="21" x2="21" y2="21" />
              </svg>
              desktop
            </button>
          </div>
        </div>
      </div>

      {/* Editing Interface */}
      {editorState.isEditing && (
        <div className="max-w-7xl mx-auto p-4">
          {/* Page Navigator */}
          <div className="mb-6 rounded-lg border p-4 bg-white shadow-sm arabic">
            <h3 className="font-medium text-gray-700 mb-4 arabic">انتقل إلى الصفحة</h3>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => handlePageChange("home_banner_text")}
                className={`rounded border px-3 py-2 text-xs font-medium ${
                  editorState.currentPage === "home_banner_text"
                    ? "bg-primary-100 text-primary-600 border-primary-500"
                    : "text-gray-500 hover:bg-gray-100"
                }`}
                aria-label="الصفحة الرئيسية"
              >
                الرئيسية
              </button>
              <button
                onClick={() => handlePageChange("product_page_title")}
                className={`rounded border px-3 py-2 text-xs font-medium ${
                  editorState.currentPage === "product_page_title"
                    ? "bg-primary-100 text-primary-600 border-primary-500"
                    : "text-gray-500 hover:bg-gray-100"
                }`}
                aria-label="المنتجات"
              >
                المنتجات
              </button>
              <button
                onClick={() => handlePageChange("packages_page_title")}
                className={`rounded border px-3 py-2 text-xs font-medium ${
                  editorState.currentPage === "packages_page_title"
                    ? "bg-primary-100 text-primary-600 border-primary-500"
                    : "text-gray-500 hover:bg-gray-100"
                }`}
                aria-label="الباكدجات"
              >
                الباكدجات
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 my-4">
              <button
                onClick={() => handlePageChange("about_page_title")}
                className={`rounded border px-3 py-2 text-xs font-medium ${
                  editorState.currentPage === "about_page_title"
                    ? "bg-primary-100 text-primary-600 border-primary-500"
                    : "text-gray-500 hover:bg-gray-100"
                }`}
                aria-label="حكاية البراند"
              >
                حكاية البراند
              </button>
              <button
                onClick={() => handlePageChange("contact_page_title")}
                className={`rounded border px-3 py-2 text-xs font-medium ${
                  editorState.currentPage === "contact_page_title"
                    ? "bg-primary-100 text-primary-600 border-primary-500"
                    : "text-gray-500 hover:bg-gray-100"
                }`}
                aria-label "تواصل معنا"
              >
                تواصل معنا
              </button>
              <button
                onClick={() => handlePageChange("policy_page_title")}
                className={`rounded border px-3 py-2 text-xs font-medium ${
                  editorState.currentPage === "policy_page_title"
                    ? "bg-primary-100 text-primary-600 border-primary-500"
                    : "text-gray-500 hover:bg-gray-100"
                }`}
                aria-label="السياسات"
              >
                السياسات
              </button>
            </div>
          </div>

          {/* Content Editor */}
          <div className="space-y-6">
            {/* Currently editing page preview */}
            <div>
              <h4 className="font-medium text-gray-700 mb-3 arabic">
                المعاينة ({editorState.currentPage})
              </h4>

              {/* Mobile Preview */}
              {editorState.showMobilePreview && (
                <div className="arithmetic">
                  {/* Mobile preview container */}
                  <div className="bg-white p-6 rounded-lg shadow-md max-w-md">
                    <h3 className="text-xl font-bold mb-4 arabic">
                      {getPreviewTitle()}
                    </h3>
                    <p className="text-gray-600 line-clamp-3">
                      {getPreviewContent()}
                    </p>
                    <p className="text-xs text-gray-500 mt-4">
                      Showing mobile preview — changes will apply to live site
                    </p>
                  </div>
                </div>
              )}

              {/* Desktop Preview */}
              {editorState.showDesktopPreview && (
                <div className="arithmetic">
                  {/* Desktop preview container */}
                  <div className="bg-white p-8 rounded-lg shadow-md max-w-2xl">
                    <h3 className="text-2xl font-bold mb-6 arabic">
                      {getPreviewTitle()}
                    </h3>
                    <p className="text-gray-600 line-clamp-4">
                      {getPreviewContent()}
                    </p>
                    <p className="text-xs text-gray-500 mt-4">
                      Showing desktop preview — changes will apply to live site
                    </p>
                  </div>
                </div>
              )}

              {/* Edit Fields */}
              <form onSubmit={e => e.preventDefault()} className="grid grid-cols-2 gap-4">
                {/* Dynamic fields based on current page */}
                {getEditableFields(content, editorState.currentPage).map((field) => (
                  <div key={field.name} className="arabic">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {field.label}
                    </label>
                    <input
                      type={field.type}
                      value={field.value}
                      onChange={(e) =>
                        setContent((prev) => ({
                          ...prev,
                          [editorState.currentPage]: {
                            ...prev[editorState.currentPage],
                            [field.name]: field.type === "textarea"
                              ? e.target.value
                              : e.target.value,
                          },
                        }))
                      }
                      className="w-full px-3 py-2 border rounded text-arabic"
                      placeholder={field.placeholder}
                      aria-label={field.label}
                    />
                  </div>
                ))}
                <button
                  type="submit"
                  className="col-span-2 bg-primary-600 text-white px-6 py-3 rounded text-sm hover:bg-primary-500 transition-colors"
                >
                  تطبيق التغييرات
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* View Site Button (when not editing) */}
      {!editorState.isEditing && (
        <div className="max-w-7xl mx-auto p-4 text-center">
          <button
            onClick={() => setEditorState((prev) => ({ ...prev, isEditing: true }))}
            className="w-full bg-primary-600 text-white px-6 py-3 rounded text-lg hover:bg-primary-500 transition-colors"
          >
            ابدأ التحرير في المحرر المباشر
          </button>
        </div>
      )}
    </div>
  )
}

// Helper functions for content preview
function getPreviewTitle(): string {
  const page = editorState.currentPage
  const mapping: Record<keyof ContentState, string> = {
    home_banner_text: "تخفيضات خاصة",
    home_section_products_title: "منتجات مميزة",
    // ... etc
  }
  return mapping[editorState.currentPage] || "محتوى الموقع"
}

function getPreviewContent(): string {
  const page = editorState.currentPage
  // Return appropriate content based on page
  return initialContent[page] || "محتوى الموقع"
}

function getEditableFields(
  content: ContentState,
  page: keyof ContentState
): Array<{ name: string; label: string; type: string; placeholder: string }> {
  const fields: Array<{
    name: string
    label: string
    type: string
    placeholder: string
  }> = []

  // Map fields based on page type
  if (page === "home_banner_text") {
    fields.push(
      { name: "home_banner_text", label: "نص البانر العلوي", type: "text", placeholder: "تخفيضات خاصة - خصم حتى 30%" }
    )
  }
  // Add more field mappings for other pages...

  return fields
}