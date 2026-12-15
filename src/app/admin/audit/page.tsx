"use client"

/** سجل التعديلات الإداري للبراند النشط فقط. */

import { useCallback, useEffect, useState } from "react"
import { getJson } from "@/lib/api/client"
import { BRANDS } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"

type Entry = {
  id: number
  actor_email: string | null
  action: string
  target: string | null
  created_at: string
}

export default function AdminAuditPage() {
  const { brand } = useActiveBrand()
  const activeBrand = brand ?? "mirad"
  const [entries, setEntries] = useState<Entry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const result = await getJson<{ entries?: Entry[] }>(
      `/api/admin/audit?brand=${activeBrand}`,
    )
    setLoading(false)
    if (!result.ok || !result.data) {
      setError("تعذّر تحميل سجل التعديلات. تأكدي من تشغيل npm run db:init ومن اتصالك.")
      return
    }
    setEntries(result.data.entries ?? [])
  }, [activeBrand])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <main className="arabic">
      <div className="mx-auto max-w-5xl px-4 py-8">
        <header className="mb-5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold text-primary-950">سجل التعديلات</h1>
            <p className="mt-1 text-sm text-gray-600">
              آخر الأنشطة الإدارية للبراند النشط فقط، بنوع التغيير والوقت والعنصر المتأثر.
            </p>
          </div>
          <span className="rounded-full bg-primary-100 px-3 py-1 text-xs font-bold text-primary-800">
            البراند: {BRANDS[activeBrand].nameAr}
          </span>
        </header>

        {error ? (
          <p className="mb-4 rounded-brand border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </p>
        ) : null}

        <div className="overflow-hidden rounded-brand border border-primary-200 bg-white shadow-sm">
          {loading ? (
            <p className="p-6 text-center text-sm text-gray-500">جارٍ التحميل…</p>
          ) : entries.length === 0 ? (
            <p className="p-6 text-center text-sm text-gray-500">
              لا توجد أنشطة مسجلة لهذا البراند بعد.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-primary-50 text-right text-xs text-primary-900">
                    <th className="px-3 py-2">النشاط</th>
                    <th className="px-3 py-2">العنصر</th>
                    <th className="px-3 py-2">المستخدم</th>
                    <th className="px-3 py-2">الوقت</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry) => (
                    <tr key={entry.id} className="border-t border-gray-100">
                      <td className="px-3 py-2 font-medium text-gray-900">{entry.action}</td>
                      <td className="px-3 py-2 text-gray-600">{entry.target ?? "—"}</td>
                      <td className="px-3 py-2 text-xs text-gray-500" dir="ltr">
                        {entry.actor_email ?? "—"}
                      </td>
                      <td className="px-3 py-2 text-xs text-gray-500">
                        {new Date(entry.created_at).toLocaleString("ar-EG")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => void load()}
          className="mt-3 rounded-brand border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50"
        >
          تحديث السجل
        </button>
      </div>
    </main>
  )
}
