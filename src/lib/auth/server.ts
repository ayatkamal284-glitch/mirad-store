/**
 * المصادقة على الخادم — جلسات لوحة التحكم في Neon Postgres.
 *
 * - كلمة المرور تُجزَّأ PBKDF2-SHA256 (نفس صيغة الواجهة: base64 + iterations).
 * - الجلسة توكن عشوائي يُرسل في كوكي HttpOnly، ويُخزَّن منه تجزئة SHA-256 فقط.
 * - كل مسار إداري حساس يستدعي getServerAdmin + hasServerPermission.
 * - لا استرداد ولا إعادة تعيين لكلمة المرور.
 */
import { createHash, randomBytes, pbkdf2, timingSafeEqual } from "node:crypto"
import { promisify } from "node:util"
import { cookies } from "next/headers"
import { NextResponse } from "next/server"
import {
  permissionRequirements,
  type AdminRole,
  type Permission,
  type SessionUser,
} from "@/lib/auth/auth"
import { isDatabaseConfigured, dbQuery, dbMutate } from "@/lib/db/neon"

const pbkdf2Async = promisify(pbkdf2)

export const SESSION_COOKIE = "mirad_admin_session"
export const SERVER_SESSION_DURATION_MS = 12 * 60 * 60 * 1000
export const PBKDF2_ITERATIONS = 210_000
export const PRIMARY_ADMIN_EMAIL = "ayatkamal284@gmail.com"

export type ServerAdmin = {
  id: number
  email: string
  role: AdminRole
  full_name_ar: string
  brand_id: string
  expires_at: string
}

type AdminRow = {
  id: number
  email: string
  role: string
  full_name_ar: string
  brand_id: string
  password_hash: string | null
  expires_at: string
}

function sessionSecret(): string {
  const explicit = process.env.SESSION_SECRET?.trim()
  if (explicit) return explicit
  // لا سر افتراضي معروف في الإنتاج: نشتق سراً فريداً من متغير خادم لا يظهر للعميل.
  const dbUrl =
    process.env.DATABASE_URL ?? process.env.POSTGRES_URL ?? process.env.DATABASE_URL_UNPOOLED
  if (dbUrl) {
    return createHash("sha256").update(`mirad-admin-session:${dbUrl}`).digest("hex")
  }
  return "mirad-dev-session-secret"
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(`${sessionSecret()}:${token}`).digest("hex")
}

/** تجزئة كلمة المرور بنفس صيغة Web Crypto في الواجهة (base64). */
export async function derivePasswordHash(
  password: string,
  saltBase64: string,
  iterations = PBKDF2_ITERATIONS,
): Promise<string> {
  const salt = Buffer.from(saltBase64, "base64")
  const bits = (await pbkdf2Async(password, salt, iterations, 32, "sha256")) as Buffer
  return bits.toString("base64")
}

export function createSalt(): string {
  return randomBytes(16).toString("base64")
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  if (left.length !== right.length) return false
  return timingSafeEqual(left, right)
}

export async function verifyPassword(
  password: string,
  hash: string,
  salt: string,
  iterations: number | null,
): Promise<boolean> {
  const candidate = await derivePasswordHash(password, salt, iterations ?? PBKDF2_ITERATIONS)
  return safeEqual(candidate, hash)
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function isAdminRole(value: unknown): value is AdminRole {
  return value === "super_admin" || value === "moderator"
}

export function hasServerPermission(role: AdminRole, permission: Permission): boolean {
  const allowed = permissionRequirements[permission] ?? []
  return allowed.includes(role)
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: Math.floor(SERVER_SESSION_DURATION_MS / 1000),
  }
}

/** ينشئ جلسة خادم ويحفظ تجزئتها فقط. يعيد التوكن الخام للكوكي. */
export async function createServerSession(user: {
  id: number
  email: string
  role: AdminRole
}): Promise<{ token: string; expiresAt: Date }> {
  const token = randomBytes(32).toString("base64url")
  const tokenHash = hashSessionToken(token)
  const expiresAt = new Date(Date.now() + SERVER_SESSION_DURATION_MS)
  await dbMutate(
    `INSERT INTO admin_sessions (token_hash, user_id, email, role, expires_at)
     VALUES ($1, $2, $3, $4, $5)`,
    [tokenHash, user.id, user.email, user.role, expiresAt.toISOString()],
  )
  // تنظيف الجلسات المنتهية بأمان ودون تعطيل العملية عند الفشل.
  void dbMutate(`DELETE FROM admin_sessions WHERE expires_at < now()`).catch(() => undefined)
  return { token, expiresAt }
}

export async function deleteServerSession(token: string | null | undefined): Promise<void> {
  if (!token) return
  if (!isDatabaseConfigured()) return
  await dbMutate(`DELETE FROM admin_sessions WHERE token_hash = $1`, [
    hashSessionToken(token),
  ]).catch(() => undefined)
}

/** يقرأ التوكن من كوكي الطلب (NextRequest) أو من cookies() في Route Handler. */
export function readSessionToken(request?: Request): string | null {
  if (request) {
    const header = request.headers.get("cookie") ?? ""
    for (const part of header.split(";")) {
      const [name, ...value] = part.trim().split("=")
      if (name === SESSION_COOKIE) return decodeURIComponent(value.join("="))
    }
    return null
  }
  try {
    return cookies().get(SESSION_COOKIE)?.value ?? null
  } catch {
    return null
  }
}

/** جلسة المشرفة الحالية من قاعدة البيانات، أو null. */
export async function getServerAdmin(request?: Request): Promise<ServerAdmin | null> {
  if (!isDatabaseConfigured()) return null
  const token = readSessionToken(request)
  if (!token) return null

  try {
    const rows = await dbQuery<AdminRow>(
      `SELECT u.id, u.email, u.role, u.full_name_ar, u.brand_id,
              u.password_hash, s.expires_at
       FROM admin_sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1 AND s.expires_at > now()
         AND u.password_hash IS NOT NULL
       LIMIT 1`,
      [hashSessionToken(token)],
    )
    const row = rows[0]
    if (!row) return null
    const email = normalizeEmail(row.email)
    const role: AdminRole =
      email === PRIMARY_ADMIN_EMAIL ? "super_admin" : isAdminRole(row.role) ? row.role : "moderator"
    return {
      id: row.id,
      email,
      role,
      full_name_ar: row.full_name_ar,
      brand_id: row.brand_id,
      expires_at: row.expires_at,
    }
  } catch {
    return null
  }
}

/** جلسة التوافق مع الواجهة (localStorage) بعد نجاح الدخول من الخادم. */
export function toSessionUser(admin: {
  id: number
  email: string
  role: AdminRole
  full_name_ar: string
  brand_id: string
}): SessionUser {
  const issued = Date.now()
  return {
    id: admin.id,
    email: admin.email,
    role: admin.role,
    brand_id: admin.brand_id || "mirad",
    full_name_ar: admin.full_name_ar,
    issued_at: issued,
    expires_at: issued + SERVER_SESSION_DURATION_MS,
    server_verified: true,
  }
}

/** استجابة 401/403 موحّدة للمسارات الإدارية. */
export async function authorize(
  permission: Permission,
  request?: Request,
): Promise<{ admin: ServerAdmin; response: null } | { admin: null; response: NextResponse }> {
  if (!isDatabaseConfigured()) {
    return {
      admin: null,
      response: NextResponse.json(
        { error: "قاعدة البيانات غير مربوطة على هذا النشر بعد." },
        { status: 503 },
      ),
    }
  }
  const admin = await getServerAdmin(request)
  if (!admin) {
    return {
      admin: null,
      response: NextResponse.json(
        { error: "الجلسة غير صالحة أو منتهية. سجّلي الدخول من جديد." },
        { status: 401 },
      ),
    }
  }
  if (!hasServerPermission(admin.role, permission)) {
    return {
      admin: null,
      response: NextResponse.json(
        { error: "لا تملك صلاحية الوصول إلى هذا القسم." },
        { status: 403 },
      ),
    }
  }
  return { admin, response: null }
}
