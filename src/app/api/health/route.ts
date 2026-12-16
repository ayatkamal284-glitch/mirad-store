/**
 * GET /api/health
 * فحص سريع لجاهزية النشر دون كشف أي أسرار.
 */
import { isDatabaseConfigured } from "@/lib/db/runtime"
import { isBlobConfigured } from "@/lib/storage/blob"
import { isRedisConfigured } from "@/lib/cache/redis"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  return Response.json({
    ok: true,
    service: "mirad-store",
    database: isDatabaseConfigured() ? "configured" : "missing",
    blob: isBlobConfigured(request) ? "configured" : "missing",
    redis: isRedisConfigured() ? "configured" : "missing",
    time: new Date().toISOString(),
  })
}
