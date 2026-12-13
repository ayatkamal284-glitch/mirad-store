"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  addAdmin,
  getCurrentUser,
  hasPermission,
  listAdmins,
  removeAdmin,
  updateAdminRole,
  type AdminAccount,
  type AdminRole,
  type SessionUser,
} from "@/lib/auth/auth"

const ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: "مديرة عامة",
  moderator: "مشرفة",
}

export default function AdminAdminsPage() {
  const [user, setUser] = useState<SessionUser | null>(null)
  const [accounts, setAccounts] = useState<AdminAccount[]>([])
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [role, setRole] = useState<AdminRole>("moderator")
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(
    null,
  )

  const refresh = () => setAccounts(listAdmins())

  useEffect(() => {
    setUser(getCurrentUser())
    refresh()
  }, [])

  const isAllowed = Boolean(user && hasPermission(user, "manage_admins"))
  const pendingCount = useMemo(
    () => accounts.filter((account) => !account.password_set_at).length,
    [accounts],
  )

  const handleAdd = (event: React.FormEvent) => {
    event.preventDefault()
    const result = addAdmin({ email, full_name_ar: name, role })
    if (!result.success) {
      setMessage({ type: "error", text: result.error ?? "تعذّر إضافة الحساب." })
      return
    }
    setMessage({
      type: "success",
      text: `تمت إضافة ${name.trim()} — ستُعيَّن كلمة المرور من خلال أول دخول لها.`,
    })
    setName("")
    setEmail("")
    setRole("moderator")
    refresh()
  }

  const handleRoleChange = (account: AdminAccount, nextRole: AdminRole) => {
    const result = updateAdminRole(account.email, nextRole)
    if (!result.success) {
      setMessage({ type: "error", text: result.error ?? "تعذّر تعديل الدور." })
      return
    }
    setMessage({
      type: "success",
      text: `تم تحديث دور ${account.full_name_ar} إلى «${ROLE_LABELS[nextRole]}».`,
    })
    refresh()
  }

  const handleRemove = (account: AdminAccount) => {
    if (account.email === user?.email) {
      setMessage({ type: "error", text: "لا يمكنك حذف حسابك الحالي." })
      return
    }
    const confirmed = window.confirm(
      `هل تريدين حذف حساب ${account.full_name_ar} (${account.email})؟ لن يستطيع الدخول بعد ذلك.`,
    )
    if (!confirmed) return
    const result = removeAdmin(account.email)
    if (!result.success) {
      setMessage({ type: "error", text: result.error ?? "تعذّر حذف الحساب." })
      return
    }
    setMessage({ type: "success", text: "تم حذف الحساب بنجاح." })
    refresh()
  }

  if (!user) return null

  if (!isAllowed) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16">
        <div className="card text-center">
          <h1 className="mb-2 text-2xl font-bold text-red-700">وصول غير مصرّح</h1>
          <p className="mb-4 text-sm text-gray-600">
            إدارة المشرفات متاحة للمديرة العامة فقط.
          </p>
          <Link href="/admin/orders/" className="btn-primary">
            العودة إلى الطلبات
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="arabic">
      <div className="mx-auto max-w-5xl px-4 py-8">
        <header className="mb-6">
          <h1 className="text-2xl font-bold text-primary-950">إدارة المشرفات</h1>
          <p className="mt-1 text-sm text-gray-600">
            الحساب الأساسي ثابت، ويمكنك إضافة مشرفات بصلاحيات محدودة. كل مشرفة
            تعيّن كلمة مرورها بنفسها عند أول دخول.
          </p>
        </header>

        {message ? (
          <div
            className={`mb-5 rounded-brand border px-4 py-3 text-sm ${
              message.type === "success"
                ? "border-green-200 bg-green-50 text-green-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {message.text}
          </div>
        ) : null}

        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
          <div className="card">
            <div className="text-xs text-gray-500">إجمالي الحسابات</div>
            <div className="mt-1 text-xl font-bold text-primary-950">{accounts.length}</div>
          </div>
          <div className="card">
            <div className="text-xs text-gray-500">مشرفات بانتظار أول دخول</div>
            <div className="mt-1 text-xl font-bold text-amber-700">{pendingCount}</div>
          </div>
          <div className="card">
            <div className="text-xs text-gray-500">الحساب الأساسي</div>
            <div className="numeric mt-1 text-sm font-bold text-primary-950" dir="ltr">
              ayatkamal284@gmail.com
            </div>
          </div>
        </div>

        {/* إضافة مشرفة */}
        <section className="card mb-6">
          <h2 className="mb-3 font-bold text-primary-950">إضافة مشرفة جديدة</h2>
          <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div className="sm:col-span-1">
              <label htmlFor="admin-name" className="mb-1 block text-xs font-medium text-gray-600">
                الاسم
              </label>
              <input
                id="admin-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="input-field"
                placeholder="اسم المشرفة"
                required
                minLength={3}
              />
            </div>
            <div className="sm:col-span-1">
              <label htmlFor="admin-new-email" className="mb-1 block text-xs font-medium text-gray-600">
                البريد الإلكتروني
              </label>
              <input
                id="admin-new-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="input-field"
                placeholder="name@example.com"
                dir="ltr"
                required
              />
            </div>
            <div className="sm:col-span-1">
              <label htmlFor="admin-role" className="mb-1 block text-xs font-medium text-gray-600">
                الدور
              </label>
              <select
                id="admin-role"
                value={role}
                onChange={(event) => setRole(event.target.value as AdminRole)}
                className="input-field"
              >
                <option value="moderator">مشرفة — طلبات وعملاء</option>
                <option value="super_admin">مديرة عامة — كل الصلاحيات</option>
              </select>
            </div>
            <div className="flex items-end">
              <button type="submit" className="btn-primary w-full">
                إضافة المشرفة
              </button>
            </div>
          </form>
          <p className="mt-2 text-[11px] leading-6 text-gray-500">
            لا تُحفظ أي كلمة مرور من هنا. عند أول دخول للحساب تُنشئ المشرفة كلمة
            مرورها وتُثبَّت كتجزئة آمنة. لا توجد خاصية استعادة أو إعادة تعيين.
          </p>
        </section>

        {/* قائمة الحسابات */}
        <section className="overflow-hidden rounded-brand border border-primary-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
            <h2 className="font-bold text-primary-950">الحسابات الإدارية</h2>
            <span className="text-xs text-gray-500">{accounts.length} حساب</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-primary-100 bg-primary-50/60 text-right text-xs text-primary-900">
                  <th className="px-3 py-3">المشرفة</th>
                  <th className="px-3 py-3">الدور</th>
                  <th className="px-3 py-3">كلمة المرور</th>
                  <th className="px-3 py-3">تاريخ الإضافة</th>
                  <th className="px-3 py-3">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {accounts.map((account) => {
                  const isPrimary = account.is_primary
                  const isSelf = account.email === user.email
                  return (
                    <tr key={account.email} className="border-b border-gray-100 align-top">
                      <td className="px-3 py-3">
                        <div className="font-medium text-gray-900">{account.full_name_ar}</div>
                        <div className="numeric text-[11px] text-gray-500" dir="ltr">
                          {account.email}
                        </div>
                        {isPrimary ? (
                          <span className="mt-1 inline-block rounded-full bg-accent-100 px-2 py-0.5 text-[10px] font-bold text-accent-800">
                            الحساب الأساسي
                          </span>
                        ) : null}
                        {isSelf ? (
                          <span className="mt-1 mr-1 inline-block rounded-full bg-primary-100 px-2 py-0.5 text-[10px] font-bold text-primary-800">
                            أنت
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-3">
                        {isPrimary || isSelf ? (
                          <span className="rounded-full bg-primary-50 px-2 py-1 text-xs font-medium text-primary-800">
                            {ROLE_LABELS[account.role]}
                          </span>
                        ) : (
                          <select
                            value={account.role}
                            onChange={(event) =>
                              handleRoleChange(account, event.target.value as AdminRole)
                            }
                            className="rounded-brand border border-gray-200 bg-white px-2 py-1 text-xs"
                            aria-label={`دور ${account.full_name_ar}`}
                          >
                            <option value="moderator">مشرفة</option>
                            <option value="super_admin">مديرة عامة</option>
                          </select>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        {account.password_set_at ? (
                          <span className="rounded-full bg-green-100 px-2 py-1 text-[11px] font-medium text-green-800">
                            مُثبّتة
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-100 px-2 py-1 text-[11px] font-medium text-amber-800">
                            بانتظار أول دخول
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-xs text-gray-600">
                        {new Intl.DateTimeFormat("ar-EG", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        }).format(new Date(account.created_at))}
                      </td>
                      <td className="px-3 py-3">
                        {isPrimary ? (
                          <span className="text-[11px] text-gray-400">لا يمكن حذفه</span>
                        ) : isSelf ? (
                          <span className="text-[11px] text-gray-400">حسابك الحالي</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleRemove(account)}
                            className="rounded-brand border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100"
                          >
                            حذف
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>

        <p className="mt-4 text-xs leading-6 text-gray-500">
          الصلاحيات: المديرة العامة تملك كل الصلاحيات، والمشرفة تتابع الطلبات
          وتحدّث حالاتها وتتواصل مع العميلات وتطبع الفاتورة/البوليصة فقط، دون
          الإعدادات المالية أو التعديلات الجذرية أو إدارة المشرفات.
        </p>
      </div>
    </main>
  )
}
