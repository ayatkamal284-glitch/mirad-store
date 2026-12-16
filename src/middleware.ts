/**
 * حارس خادم أولي لصفحات لوحة التحكم.
 *
 * - على Vercel مع قاعدة بيانات: يمنع تحميل صفحات /admin بدون كوكي جلسة.
 *   التحقق الكامل من الجلسة والصلاحيات يتم في الخادم (API Routes) وفي تخطيط
 *   الإدارة بعد قراءة الكوكي HttpOnly.
 * - محلياً بدون قاعدة بيانات: يُسمح بالمرور حتى يعمل الوضع المحلي الاحتياطي
 *   (localStorage) كما في المراحل 1–6.
 */
import { NextResponse, type NextRequest } from "next/server"
import { getCloudflareContext } from "@opennextjs/cloudflare"

const SESSION_COOKIE = "mirad_admin_session"

/** هل ربط D1 متاح في بيئة Worker الحالية؟ (في تطوير Node يعود false بهدوء) */
function hasDatabaseBinding(): boolean {
  try {
    return Boolean((getCloudflareContext().env as { DB?: unknown }).DB)
  } catch {
    return false
  }
}

export function middleware(request: NextRequest) {
  const configured = hasDatabaseBinding()
  if (!configured) return NextResponse.next()

  const { pathname } = request.nextUrl
  if (!pathname.startsWith("/admin") || pathname.startsWith("/admin/login")) {
    return NextResponse.next()
  }
  if (!request.cookies.get(SESSION_COOKIE)?.value) {
    return NextResponse.redirect(new URL("/admin/login/", request.url))
  }
  return NextResponse.next()
}

export const config = {
  matcher: ["/admin/:path*"],
}
