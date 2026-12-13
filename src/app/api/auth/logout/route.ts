/**
 * POST /api/auth/logout
 * يحذف جلسة الخادم ويمسح الكوكي. لا يمس الحساب أو كلمة المرور.
 */
import { NextResponse } from "next/server"
import {
  SESSION_COOKIE,
  deleteServerSession,
  readSessionToken,
  sessionCookieOptions,
} from "@/lib/auth/server"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  const token = readSessionToken(request)
  await deleteServerSession(token)
  const response = NextResponse.json({ ok: true })
  response.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 })
  return response
}
