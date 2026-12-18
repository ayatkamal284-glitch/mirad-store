/**
 * طبقة الكاش — تم تعطيل Redis للاعتماد الكامل على Cloudflare Workers + D1 مباشرة.
 */

export const STOREFRONT_CACHE_TTL_SECONDS = 0
export const STOREFRONT_CACHE_PREFIX = "mirad:cache:storefront:v3"

export function storefrontCacheKey(brand: string | null | undefined): string {
  return `${STOREFRONT_CACHE_PREFIX}:${brand || "mirad"}`
}

export function isRedisConfigured(): boolean {
  return false
}

export async function cacheGet<T>(_key: string): Promise<T | null> {
  return null
}

export async function cacheSet(_key: string, _value: unknown, _ttlSeconds: number): Promise<boolean> {
  return false
}

export async function cacheDelete(..._keys: string[]): Promise<void> {
  return
}

export async function invalidateStorefrontCache(_brand?: string | null): Promise<void> {
  return
}

export async function rateLimit(
  _key: string,
  limit: number,
  windowSeconds: number
): Promise<{ allowed: boolean; remaining: number; resetSeconds: number }> {
  return { allowed: true, remaining: limit, resetSeconds: windowSeconds }
}
