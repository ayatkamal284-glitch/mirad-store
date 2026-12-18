/**
 * تحديد معدل الطلبات للـ API عبر Upstash Redis.
 * عند غياب Redis يمر الطلب (fallback محلي/Neon) دون تعطيل المتجر.
 */
import { NextResponse } from "next/server"
import { createHash } from "node:crypto"
import { rateLimit } from "./redis"

/** عنوان العميلة من رؤوس Vercel/الوكيل (مع تفضيل الرؤوس التي تضبطها المنصة). */
export function clientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip")?.trim()
  if (cfIp) return cfIp
  const realIp = request.headers.get("x-real-ip")?.trim()
  if (realIp) return realIp
  const vercelIp = request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim()
  if (vercelIp) return vercelIp
  const forwarded = request.headers.get("x-forwarded-for")
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim()
    if (first) return first
  }
  return "unknown"
}

/**
 * يفرض حداً على نطاق معيّن. يعيد استجابة 429 عربية عند التجاوز، أو null.
 */
export async function enforceRateLimit(
  request: Request,
  scope: string,
  limit: number,
  windowSeconds: number,
  extra?: string,
): Promise<NextResponse | null> {
  // لا نخزّن البريد أو أي معرّف حساس كنص في مفاتيح Redis.
  const extraKey = extra
    ? createHash("sha256").update(extra).digest("hex").slice(0, 16)
    : ""
  const key = `${scope}:${clientIp(request)}${extraKey ? `:${extraKey}` : ""}`
  const result = await rateLimit(key, limit, windowSeconds)
  if (result.allowed) return null

  const retryAfter = Math.max(1, result.resetSeconds)
  return NextResponse.json(
    {
      error: "تم تجاوز الحد المسموح من المحاولات. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.",
      retry_after: retryAfter,
    },
    { status: 429, headers: { "Retry-After": String(retryAfter) } },
  )
}
