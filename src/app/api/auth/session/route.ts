/**
 * GET /api/auth/session
 * حالة جلسة لوحة التحكم على الخادم (من الكوكي HttpOnly).
 */
import { NextResponse } from "next/server"
import { getServerAdmin } from "@/lib/auth/server"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const admin = await getServerAdmin(request)
  return NextResponse.json({
    authenticated: Boolean(admin),
    admin: admin
      ? {
          id: admin.id,
          email: admin.email,
          role: admin.role,
          full_name_ar: admin.full_name_ar,
          expires_at: admin.expires_at,
        }
      : null,
  })
}
