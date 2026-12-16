"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import {
  getCurrentUser,
  loginUser,
  setupAdminPassword,
} from "@/lib/auth/auth"
import { resetAdminGateway } from "@/lib/admin/gateway"

type SetupInfo = {
  email: string
  full_name_ar: string
  role: "super_admin" | "moderator"
  is_primary: boolean
}

export default function AdminLoginPage() {
  const router = useRouter()
  const [mode, setMode] = useState<"login" | "setup">("login")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [setupInfo, setSetupInfo] = useState<SetupInfo | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (getCurrentUser()) {
      router.replace("/admin/")
    }
  }, [router])

  const resetMessages = () => {
    setError(null)
  }

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault()
    setLoading(true)
    resetMessages()

    try {
      const result = await loginUser(email, password)
      if (result.needsSetup && result.account) {
        setSetupInfo(result.account)
        setMode("setup")
        setPassword("")
        setConfirmPassword("")
        return
      }
      if (result.success) {
        // الدخول التالي يبدأ ببوابة اختيار البراند.
        resetAdminGateway()
        router.replace("/admin/")
        return
      }
      setError(result.error ?? "تعذّر تسجيل الدخول.")
    } finally {
      setLoading(false)
    }
  }

  const handleSetup = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!setupInfo) return
    setLoading(true)
    resetMessages()

    try {
      const result = await setupAdminPassword({
        email: setupInfo.email,
        password,
        confirmPassword,
        fullName: setupInfo.full_name_ar,
      })
      if (result.success) {
        resetAdminGateway()
        router.replace("/admin/")
        return
      }
      setError(result.error ?? "تعذّر إتمام أول دخول.")
    } finally {
      setLoading(false)
    }
  }

  const isSetup = mode === "setup" && setupInfo

  return (
    <main className="arabic min-h-screen bg-surface">
      <div className="mx-auto grid min-h-screen max-w-6xl items-center gap-8 px-4 py-10 lg:grid-cols-[1.1fr_0.9fr]">
        {/* الهوية الجانبية */}
        <section className="hidden lg:block">
          <div className="rounded-3xl bg-primary-900 p-10 text-white shadow-xl">
            <div className="mb-8 flex items-center gap-4">
              <img
                src="/images/mirad/logo-mirad.jpg"
                alt="شعار مِيرَاد"
                className="h-16 w-16 rounded-full border-2 border-accent-400 object-cover"
              />
              <div>
                <h1 className="text-3xl font-bold">مِيرَاد</h1>
                <p className="text-sm text-primary-100">جمال من قلب الطبيعة</p>
              </div>
            </div>

            <h2 className="mb-3 text-2xl font-bold leading-relaxed">
              لوحة تحكم المتجر
            </h2>
            <p className="mb-8 max-w-md text-sm leading-8 text-primary-100">
              متابعة الطلبات، تحديث حالاتها، التواصل مع العميلات، وطباعة الفواتير
              وبوالص الشحن — في مكان واحد وبعربية واضحة.
            </p>

            <ul className="space-y-3 text-sm text-primary-50">
              <li className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-500 text-primary-950">✓</span>
                إدارة كاملة للطلبات والعملاء
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-500 text-primary-950">✓</span>
                تحديث حالة الطلب في خطوات واضحة
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-500 text-primary-950">✓</span>
                واتساب مباشر وطباعة الفاتورة والبوليصة
              </li>
            </ul>

            <div className="mt-10 rounded-2xl border border-primary-700 bg-primary-950/40 p-4 text-xs leading-7 text-primary-100">
              الدخول مقصور على الحسابات المصرّح بها فقط. كلمة المرور تُحفظ
              كتجزئة آمنة ولا توجد خاصية استعادة أو إعادة تعيين.
            </div>
          </div>
        </section>

        {/* نموذج الدخول */}
        <section>
          <div className="mx-auto w-full max-w-md">
            <div className="mb-6 flex items-center justify-between">
              <Link href="/" className="text-sm font-medium text-primary-700 hover:underline">
                ← العودة إلى المتجر
              </Link>
              <span className="rounded-full bg-primary-100 px-3 py-1 text-[11px] font-bold text-primary-800">
                دخول آمن
              </span>
            </div>

            <div className="card p-6 sm:p-8">
              <div className="mb-6 text-center lg:text-right">
                <div className="mb-3 flex items-center justify-center gap-3 lg:justify-start">
                  <img
                    src="/images/mirad/logo-mirad.jpg"
                    alt="شعار مِيرَاد"
                    className="h-12 w-12 rounded-full border-2 border-accent-400 object-cover lg:hidden"
                  />
                  <div>
                    <h1 className="text-2xl font-bold text-primary-950">
                      {isSetup ? "أول دخول للحساب" : "تسجيل الدخول"}
                    </h1>
                    <p className="mt-1 text-xs text-gray-500">
                      {isSetup
                        ? "أنشئي كلمة مرور هذا الحساب لتثبيتها بأمان"
                        : "لوحة تحكم مِيرَاد — للحسابات المصرّح بها"}
                    </p>
                  </div>
                </div>
              </div>

              {isSetup ? (
                <div className="mb-4 rounded-brand border border-accent-200 bg-accent-50 p-3 text-xs leading-6 text-primary-900">
                  <p className="font-bold">
                    {setupInfo.full_name_ar}
                    {setupInfo.is_primary ? " — الحساب الأساسي" : ""}
                  </p>
                  <p className="numeric" dir="ltr">{setupInfo.email}</p>
                  <p className="mt-1 text-primary-800">
                    لم تُعيَّن كلمة مرور لهذا الحساب بعد. عيّنيها الآن مع تأكيدها.
                  </p>
                </div>
              ) : null}

              <form onSubmit={isSetup ? handleSetup : handleLogin} className="space-y-4">
                {!isSetup ? (
                  <div>
                    <label htmlFor="admin-email" className="mb-1 block text-sm font-medium text-gray-700">
                      البريد الإلكتروني
                    </label>
                    <input
                      id="admin-email"
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="input-field"
                      placeholder="name@example.com"
                      autoComplete="username"
                      dir="ltr"
                      required
                    />
                  </div>
                ) : (
                  <div>
                    <label htmlFor="setup-email" className="mb-1 block text-sm font-medium text-gray-700">
                      البريد الإلكتروني
                    </label>
                    <input
                      id="setup-email"
                      type="email"
                      value={setupInfo.email}
                      className="input-field bg-gray-50"
                      dir="ltr"
                      readOnly
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="admin-password" className="mb-1 block text-sm font-medium text-gray-700">
                    {isSetup ? "كلمة المرور الجديدة" : "كلمة المرور"}
                  </label>
                  <div className="relative">
                    <input
                      id="admin-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className="input-field pl-16"
                      placeholder={isSetup ? "8 أحرف على الأقل" : "كلمة المرور"}
                      autoComplete={isSetup ? "new-password" : "current-password"}
                      required
                      minLength={isSetup ? 8 : undefined}
                      dir="ltr"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      className="absolute left-2 top-1/2 -translate-y-1/2 rounded px-2 py-1 text-[11px] font-medium text-primary-700 hover:bg-primary-50"
                    >
                      {showPassword ? "إخفاء" : "إظهار"}
                    </button>
                  </div>
                </div>

                {isSetup ? (
                  <div>
                    <label htmlFor="admin-confirm" className="mb-1 block text-sm font-medium text-gray-700">
                      تأكيد كلمة المرور
                    </label>
                    <input
                      id="admin-confirm"
                      type={showPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      className="input-field"
                      placeholder="أعيدي كتابة كلمة المرور"
                      autoComplete="new-password"
                      required
                      minLength={8}
                      dir="ltr"
                    />
                  </div>
                ) : null}

                {error ? (
                  <div className="rounded-brand border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">
                    {error}
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full py-3 text-base"
                >
                  {loading ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      جارٍ المعالجة…
                    </>
                  ) : isSetup ? (
                    "تثبيت كلمة المرور والدخول"
                  ) : (
                    "الدخول إلى لوحة التحكم"
                  )}
                </button>

                {isSetup ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login")
                      setSetupInfo(null)
                      setPassword("")
                      setConfirmPassword("")
                      setError(null)
                    }}
                    className="w-full rounded-brand border border-gray-200 py-2 text-sm text-gray-600 transition-colors hover:bg-gray-50"
                  >
                    العودة لتسجيل الدخول
                  </button>
                ) : null}
              </form>

              <p className="mt-5 border-t border-gray-100 pt-4 text-[11px] leading-6 text-gray-500">
                لا توجد خاصية استرداد أو إعادة تعيين لكلمة المرور. احتفظي بها في
                مكان آمن. لإضافة مشرفة جديدة، تستخدم المديرة العامة قسم
                «المشرفات» داخل لوحة التحكم.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
