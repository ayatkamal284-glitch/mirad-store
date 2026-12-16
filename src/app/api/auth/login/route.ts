/**
 * POST /api/auth/login
 * دخول لوحة التحكم: يتحقق من الحساب في Neon وينشئ جلسة خادم HttpOnly.
 * إن لم تُضبط قاعدة البيانات يعيد 503 فتستخدم الواجهة الوضع المحلي.
 */
import { NextResponse } from "next/server"
import {
  createServerSession,
  isAdminRole,
  normalizeEmail,
  sessionCookieOptions,
  toSessionUser,
  verifyPassword,
  SESSION_COOKIE,
  PRIMARY_ADMIN_EMAIL,
} from "@/lib/auth/server"
import { apiError, jsonError, readJsonBody } from "@/lib/api/server"
import { enforceRateLimit } from "@/lib/cache/rate-limit"
import { dbMutate, dbQuery, isDatabaseConfigured } from "@/lib/db/runtime"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type LoginBody = { email?: string; password?: string }

type AdminUserRow = {
  id: number
  email: string
  role: string
  full_name_ar: string
  brand_id: string
  password_hash: string | null
  password_salt: string | null
  password_iterations: number | null
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return jsonError("قاعدة البيانات غير مربوطة على هذا النشر بعد.", 503)
  }

  const body = await readJsonBody<LoginBody>(request)
  const email = normalizeEmail(body?.email ?? "")
  const password = body?.password ?? ""

  if (!email) return jsonError("يرجى إدخال البريد الإلكتروني.")

  // حماية من محاولات التخمين: حد عام للـ IP وحد أدق لكل بريد.
  const ipLimited = await enforceRateLimit(request, "login-ip", 20, 600)
  if (ipLimited) return ipLimited
  const emailLimited = await enforceRateLimit(request, "login", 5, 600, email)
  if (emailLimited) return emailLimited

  try {
    const users = await dbQuery<AdminUserRow>(
      `SELECT id, email, role, full_name_ar, brand_id,
              password_hash, password_salt, password_iterations
       FROM users
       WHERE brand_id = 'mirad' AND lower(email) = $1
       LIMIT 1`,
      [email],
    )
    const user = users[0]
    if (!user || !["super_admin", "moderator", "admin"].includes(user.role)) {
      return jsonError("هذا البريد الإلكتروني غير مصرّح له بالدخول إلى لوحة التحكم.", 403)
    }

    const role = email === PRIMARY_ADMIN_EMAIL ? "super_admin" : isAdminRole(user.role) ? user.role : "moderator"

    if (!user.password_hash || !user.password_salt) {
      return NextResponse.json({
        success: false,
        user: null,
        error: null,
        needsSetup: true,
        account: {
          email: user.email,
          full_name_ar: user.full_name_ar,
          role,
          is_primary: email === PRIMARY_ADMIN_EMAIL,
        },
      })
    }

    if (!password) return jsonError("يرجى إدخال كلمة المرور.")

    const valid = await verifyPassword(
      password,
      user.password_hash,
      user.password_salt,
      user.password_iterations,
    )
    if (!valid) return jsonError("كلمة المرور غير صحيحة.", 401)

    const session = await createServerSession({ id: user.id, email, role })
    await dbMutate(`UPDATE users SET last_login_at = now() WHERE id = $1`, [user.id])

    const response = NextResponse.json({
      success: true,
      user: toSessionUser({
        id: user.id,
        email,
        role,
        full_name_ar: user.full_name_ar,
        brand_id: user.brand_id,
      }),
      error: null,
    })
    response.cookies.set(SESSION_COOKIE, session.token, sessionCookieOptions())
    return response
  } catch (error) {
    return apiError(error)
  }
}
