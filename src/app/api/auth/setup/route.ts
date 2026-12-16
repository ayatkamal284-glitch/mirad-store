/**
 * POST /api/auth/setup
 * أول دخول فقط: تعيين كلمة المرور وتأكيدها ثم تثبيت تجزئة PBKDF2.
 * لا تعمل إذا سبق تعيين كلمة المرور — لا يوجد استرداد أو إعادة تعيين.
 */
import { NextResponse } from "next/server"
import {
  PBKDF2_ITERATIONS,
  PRIMARY_ADMIN_EMAIL,
  SESSION_COOKIE,
  createSalt,
  createServerSession,
  derivePasswordHash,
  isAdminRole,
  normalizeEmail,
  sessionCookieOptions,
  toSessionUser,
} from "@/lib/auth/server"
import { apiError, jsonError, readJsonBody } from "@/lib/api/server"
import { dbMutate, dbQuery, isDatabaseConfigured } from "@/lib/db/runtime"
import { enforceRateLimit } from "@/lib/cache/rate-limit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type SetupBody = {
  email?: string
  password?: string
  confirmPassword?: string
  fullName?: string
}

type SetupRow = {
  id: number
  email: string
  role: string
  full_name_ar: string
  brand_id: string
  password_hash: string | null
  password_set_at: string | null
}

const MIN_PASSWORD_LENGTH = 8
const MAX_PASSWORD_LENGTH = 200

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return jsonError("قاعدة البيانات غير مربوطة على هذا النشر بعد.", 503)
  }

  const body = await readJsonBody<SetupBody>(request)
  const email = normalizeEmail(body?.email ?? "")
  const password = body?.password ?? ""
  const confirmPassword = body?.confirmPassword ?? ""

  // حماية من محاولات التخمين على نافذة أول دخول.
  const limited = await enforceRateLimit(request, "setup", 10, 600, email)
  if (limited) return limited

  const rows = await dbQuery<SetupRow>(
    `SELECT id, email, role, full_name_ar, brand_id, password_hash, password_set_at
     FROM users WHERE brand_id = 'mirad' AND lower(email) = $1 LIMIT 1`,
    [email],
  ).catch(() => [])
  const user = rows[0]
  if (!user || !["super_admin", "moderator", "admin"].includes(user.role)) {
    return jsonError("هذا البريد الإلكتروني غير مصرّح له بالدخول إلى لوحة التحكم.", 403)
  }
  if (user.password_hash || user.password_set_at) {
    return jsonError("تم تعيين كلمة مرور هذا الحساب مسبقاً. لا تتوفر خاصية إعادة التعيين.", 409)
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return jsonError(`كلمة المرور يجب أن تكون ${MIN_PASSWORD_LENGTH} أحرف على الأقل.`)
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return jsonError("كلمة المرور طويلة جداً.")
  }
  if (password !== confirmPassword) {
    return jsonError("تأكيد كلمة المرور غير مطابق.")
  }

  try {
    const salt = createSalt()
    const hash = await derivePasswordHash(password, salt, PBKDF2_ITERATIONS)
    const fullName = body?.fullName?.trim() || user.full_name_ar
    const updated = await dbMutate<SetupRow>(
      `UPDATE users
       SET password_hash = $1, password_salt = $2, password_iterations = $3,
           password_set_at = now(), full_name_ar = $4, updated_at = now()
       WHERE id = $5 AND password_hash IS NULL AND password_set_at IS NULL
       RETURNING id, email, role, full_name_ar, brand_id, password_hash, password_set_at`,
      [hash, salt, PBKDF2_ITERATIONS, fullName, user.id],
    )
    const saved = updated[0]
    if (!saved) {
      return jsonError("تم تعيين كلمة مرور هذا الحساب مسبقاً. لا تتوفر خاصية إعادة التعيين.", 409)
    }

    const role = email === PRIMARY_ADMIN_EMAIL ? "super_admin" : isAdminRole(saved.role) ? saved.role : "moderator"
    const session = await createServerSession({ id: saved.id, email, role })
    const response = NextResponse.json({
      success: true,
      user: toSessionUser({
        id: saved.id,
        email,
        role,
        full_name_ar: saved.full_name_ar,
        brand_id: saved.brand_id,
      }),
      error: null,
    })
    response.cookies.set(SESSION_COOKIE, session.token, sessionCookieOptions())
    return response
  } catch (error) {
    return apiError(error)
  }
}
