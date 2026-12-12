"use client";
import { loginUser } from "../../../lib/auth/auth"
import { useState } from "react"

export default function AdminLoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const result = loginUser(email, password)
    if (result.success) {
      // Login successful — redirect to dashboard
      // In real Next.js: router.push('/admin')
      // For now, just show success message
      setError(null)
      // Simulate redirect after short delay
      setTimeout(() => {
        // window.location.href = '/admin'
      }, 1000)
    } else {
      setError(result.error || 'خطأ غير معروف')
    }
    setLoading(false)
  }

  return (
    <main className="arabic min-h-screen flex items-center justify-center px-4 pb-12">
      <div className="max-w-xl mx-auto w-full space-y-6 text-center">
        <div>
          <h1 className="text-4xl font-bold mb-2 arabic">
            دخول المشرف
          </h1>
          <p className="text-lg text-gray-600 arabic">
            سجل دخول للوصول إلى لوحة التحكم
          </p>
        </div>

        <form onSubmit={handleLogin} className="mt-8 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
              البريد الإلكتروني
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border rounded text-arabic"
              placeholder="admin@mirad.sa"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
              كلمة المرور
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border rounded text-arabic"
              placeholder="كلمة المرور"
              required
            />
          </div>

          {error && (
            <div className="mb-4 p-3 rounded bg-red-100 text-red-800 text-arabic">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary-600 text-white px-6 py-3 rounded text-lg hover:bg-primary-500 transition-colors disabled:bg-gray-400"
          >
            {loading
              ? <span className="inline-block animate-spin h-4 w-4 mr-2"></span>
              : 'الدخول'}
          </button>
        </form>

        <p className="text-sm text-gray-500 arabic">
          credentials التجريبية:
          <br />
          <span className="ml-2 font-mono text-blue-600">admin@mirad.sa / admin123</span>
          <br />
          <span className="ml-2 font-mono text-blue-600">moderator@mirad.sa / moderator123</span>
        </p>
      </div>
    </main>
  )
}