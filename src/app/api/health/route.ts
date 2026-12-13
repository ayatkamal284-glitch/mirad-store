/**
 * GET /api/health
 * فحص سريع لجاهزية النشر دون كشف أي أسرار.
 */
import { isDatabaseConfigured } from "@/lib/db/neon"
import { isBlobConfigured } from "@/lib/storage/blob"
import { isRedisConfigured } from "@/lib/cache/redis"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  return Response.json({
    ok: true,
    service: "mirad-store",
    database: isDatabaseConfigured() ? "configured" : "missing",
    blob: isBlobConfigured() ? "configured" : "missing",
    redis: isRedisConfigured() ? "configured" : "missing",
    time: new Date().toISOString(),
  })
}
