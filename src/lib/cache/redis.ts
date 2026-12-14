/**
 * طبقة Upstash Redis (`mirad-redis`) — كاش سريع وتحديد معدل الطلبات.
 *
 * المبادئ:
 * - لا يتصل عند الاستيراد، ولا يسقط التطبيق إذا غابت الإعدادات أو فشل Redis.
 * - كل عملية لها مهلة قصيرة وقيمة احتياطية آمنة (كاش فارغ = قراءة من Neon).
 * - المتغيرات المدعومة:
 *     KV_REST_API_URL / KV_REST_API_TOKEN
 *     UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN
 *     REDIS_URL (روابط Upstash: يُشتق منها عنوان REST والتوكن)
 */
import { Redis } from "@upstash/redis"

export const STOREFRONT_CACHE_TTL_SECONDS = 60
export const REDIS_TIMEOUT_MS = 1500

export const STOREFRONT_CACHE_PREFIX = "mirad:cache:storefront:v2"

/** مفتاح كاش منفصل لكل براند حتى لا تتداخل بياناتهما. */
export function storefrontCacheKey(brand: string | null | undefined): string {
  return `${STOREFRONT_CACHE_PREFIX}:${brand === "dreyyoo" ? "dreyyoo" : "mirad"}`
}

export type RateLimitResult = {
  success: boolean
  limit: number
  remaining: number
  resetSeconds: number
}

type RedisConfig = { url: string; token: string }

let cachedClient: { redis: Redis; key: string } | null = null

function readEnv(name: string): string {
  return (process.env[name] ?? "").trim()
}

/** يحدد إعدادات Redis من متغيرات Vercel/Upstash أو من REDIS_URL. */
export function resolveRedisConfig(): RedisConfig | null {
  const url = readEnv("KV_REST_API_URL") || readEnv("UPSTASH_REDIS_REST_URL")
  const token = readEnv("KV_REST_API_TOKEN") || readEnv("UPSTASH_REDIS_REST_TOKEN")
  if (url && token) return { url, token }

  const redisUrl = readEnv("REDIS_URL")
  if (!redisUrl) return null
  try {
    const parsed = new URL(redisUrl)
    // Vercel/Upstash: rediss://default:TOKEN@HOST:6379 → https://HOST + TOKEN
    if (parsed.hostname.endsWith(".upstash.io")) {
      const derivedToken = decodeURIComponent(parsed.password || "")
      if (derivedToken) return { url: `https://${parsed.hostname}`, token: derivedToken }
    }
  } catch {
    // رابط غير صالح → تجاهل
  }
  // REDIS_URL لخادم TCP غير Upstash يحتاج عميلاً مباشراً (غير مستخدم على Vercel).
  return null
}

export function isRedisConfigured(): boolean {
  return resolveRedisConfig() !== null
}

function getRedis(): Redis | null {
  const config = resolveRedisConfig()
  if (!config) return null
  const key = `${config.url}:${config.token.slice(0, 8)}`
  if (!cachedClient || cachedClient.key !== key) {
    cachedClient = {
      key,
      redis: new Redis({ url: config.url, token: config.token, retry: { retries: 1 } }),
    }
  }
  return cachedClient.redis
}

/** يغلّف أي وعد بمهلة قصيرة وقيمة احتياطية بدل التعليق أو الانفجار. */
async function withTimeout<T>(promise: Promise<T>, fallback: T, ms = REDIS_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      promise,
      new Promise<T>((resolve) => {
        timer = setTimeout(() => resolve(fallback), ms)
      }),
    ])
  } catch {
    return fallback
  } finally {
    if (timer) clearTimeout(timer)
  }
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const redis = getRedis()
  if (!redis) return null
  return withTimeout<T | null>(
    redis.get<T>(key).catch(() => null),
    null,
  )
}

export async function cacheSet(key: string, value: unknown, ttlSeconds: number): Promise<boolean> {
  const redis = getRedis()
  if (!redis) return false
  return withTimeout(
    redis
      .set(key, value, { ex: Math.max(1, Math.round(ttlSeconds)) })
      .then(() => true)
      .catch(() => false),
    false,
  )
}

export async function cacheDelete(...keys: string[]): Promise<void> {
  const redis = getRedis()
  if (!redis || keys.length === 0) return
  await withTimeout(redis.del(...keys).catch(() => 0), 0)
}

/** إبطال كاش المتجر بعد أي تعديل إداري (براند محدد أو كل البراندات). */
export async function invalidateStorefrontCache(
  brand?: "mirad" | "dreyyoo",
): Promise<void> {
  if (brand) {
    await cacheDelete(storefrontCacheKey(brand))
    return
  }
  await cacheDelete(storefrontCacheKey("mirad"), storefrontCacheKey("dreyyoo"))
}

/**
 * حد معدل ثابت النافذة: INCR + EXPIRE.
 * عند غياب Redis أو فشله يعيد success = true (لا يُعطّل المتجر).
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const fallback: RateLimitResult = {
    success: true,
    limit,
    remaining: limit,
    resetSeconds: 0,
  }
  const redis = getRedis()
  if (!redis) return fallback

  const redisKey = `mirad:ratelimit:${key}`
  try {
    const count = await withTimeout(redis.incr(redisKey), 0)
    if (count === 0) return fallback
    if (count === 1) {
      await withTimeout(redis.expire(redisKey, windowSeconds), 1)
    }
    let ttl = await withTimeout(redis.ttl(redisKey), windowSeconds)
    if (ttl < 0) {
      await withTimeout(redis.expire(redisKey, windowSeconds), 1)
      ttl = windowSeconds
    }
    return {
      success: count <= limit,
      limit,
      remaining: Math.max(0, limit - count),
      resetSeconds: ttl,
    }
  } catch {
    return fallback
  }
}
