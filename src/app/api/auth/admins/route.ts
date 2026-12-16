/**
 * /api/auth/admins
 * إدارة حسابات المشرفات — Super Admin فقط.
 * لا تُعاد أي تجزئة أو ملح إلى الواجهة.
 */
import { authorize, isAdminRole, normalizeEmail, PRIMARY_ADMIN_EMAIL } from "@/lib/auth/server"
import { apiError, jsonError, readJsonBody } from "@/lib/api/server"
import { dbMutate, dbQuery } from "@/lib/db/runtime"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type AdminRow = {
  id: number
  email: string
  full_name_ar: string
  role: string
  password_hash: string | null
  password_set_at: string | null
  created_at: string
  updated_at: string
}

function publicAdmin(row: AdminRow) {
  const email = normalizeEmail(row.email)
  return {
    id: row.id,
    email,
    full_name_ar: row.full_name_ar,
    role: email === PRIMARY_ADMIN_EMAIL ? "super_admin" : isAdminRole(row.role) ? row.role : "moderator",
    is_primary: email === PRIMARY_ADMIN_EMAIL,
    password_set: Boolean(row.password_hash && row.password_set_at),
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

const SELECT_COLUMNS = `id, email, full_name_ar, role, password_hash, password_set_at, created_at, updated_at`

export async function GET(request: Request) {
  const { response } = await authorize("manage_admins", request)
  if (response) return response
  try {
    const rows = await dbQuery<AdminRow>(
      `SELECT ${SELECT_COLUMNS} FROM users
       WHERE brand_id = 'mirad' AND role IN ('super_admin', 'moderator', 'admin')
       ORDER BY (lower(email) = $1) DESC, created_at ASC`,
      [PRIMARY_ADMIN_EMAIL],
    )
    return Response.json({ admins: rows.map(publicAdmin) })
  } catch (error) {
    return apiError(error)
  }
}

export async function POST(request: Request) {
  const { response } = await authorize("manage_admins", request)
  if (response) return response
  const body = await readJsonBody<{ email?: string; full_name_ar?: string; role?: string }>(request)
  const email = normalizeEmail(body?.email ?? "")
  const name = (body?.full_name_ar ?? "").trim()
  const role = body?.role
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonError("البريد الإلكتروني غير صالح.")
  if (name.length < 3) return jsonError("اسم المشرفة يجب أن يكون 3 أحرف على الأقل.")
  if (!isAdminRole(role)) return jsonError("الدور غير صالح.")

  try {
    const rows = await dbMutate<AdminRow>(
      `INSERT INTO users (full_name_ar, email, role, brand_id, is_email_verified)
       VALUES ($1, $2, $3, 'mirad', 1)
       ON CONFLICT (brand_id, email) DO NOTHING
       RETURNING ${SELECT_COLUMNS}`,
      [name, email, role],
    )
    if (!rows[0]) return jsonError("هذا البريد الإلكتروني مضاف بالفعل.", 409)
    return Response.json({ admin: publicAdmin(rows[0]) }, { status: 201 })
  } catch (error) {
    return apiError(error)
  }
}

export async function PATCH(request: Request) {
  const { response } = await authorize("manage_admins", request)
  if (response) return response
  const body = await readJsonBody<{ email?: string; role?: string }>(request)
  const email = normalizeEmail(body?.email ?? "")
  if (email === PRIMARY_ADMIN_EMAIL) return jsonError("لا يمكن تغيير دور الحساب الأساسي.", 403)
  if (!isAdminRole(body?.role)) return jsonError("الدور غير صالح.")

  try {
    const rows = await dbMutate<AdminRow>(
      `UPDATE users SET role = $1, updated_at = now()
       WHERE brand_id = 'mirad' AND lower(email) = $2 AND role IN ('super_admin', 'moderator', 'admin')
       RETURNING ${SELECT_COLUMNS}`,
      [body?.role, email],
    )
    if (!rows[0]) return jsonError("الحساب غير موجود.", 404)
    await dbMutate(`DELETE FROM admin_sessions WHERE user_id = $1`, [rows[0].id])
    return Response.json({ admin: publicAdmin(rows[0]) })
  } catch (error) {
    return apiError(error)
  }
}

export async function DELETE(request: Request) {
  const { response } = await authorize("manage_admins", request)
  if (response) return response
  const body = await readJsonBody<{ email?: string }>(request)
  const email = normalizeEmail(body?.email ?? "")
  if (email === PRIMARY_ADMIN_EMAIL) return jsonError("لا يمكن حذف الحساب الأساسي.", 403)

  try {
    const rows = await dbMutate<{ id: number }>(
      `DELETE FROM users
       WHERE brand_id = 'mirad' AND lower(email) = $1 AND role IN ('super_admin', 'moderator', 'admin')
       RETURNING id`,
      [email],
    )
    if (!rows[0]) return jsonError("الحساب غير موجود.", 404)
    return Response.json({ ok: true })
  } catch (error) {
    return apiError(error)
  }
}
