/**
 * الوصول إلى ربط Cloudflare D1 (`env.DB` / mirad-db) من داخل مسارات Next.js
 * على Workers عبر OpenNext. خارج Workers (تطوير Node) يعيد null بهدوء
 * فيستمر التطبيق على المسار الاحتياطي.
 *
 * الأنواع هنا محدودة يدوياً بدل جلب كل أنواع Workers العامة.
 */

export type D1RunMeta = { last_row_id?: number; changes?: number }

export type D1Result<T = Record<string, unknown>> = {
  success: boolean
  results?: T[]
  meta?: D1RunMeta
}

export type D1PreparedStatement = {
  bind(...values: unknown[]): D1PreparedStatement
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>
  first<T = unknown>(): Promise<T | null>
  run(): Promise<D1Result<never>>
}

export type D1DatabaseLike = {
  prepare(query: string): D1PreparedStatement
  batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<Array<D1Result<T>>>
}

/** ربط D1 إن وُجد في بيئة Worker، وإلا null. لا يرمي أبداً. */
export async function getD1Database(): Promise<D1DatabaseLike | null> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare")
    const context = await getCloudflareContext({ async: true })
    const db = (context.env as unknown as { DB?: D1DatabaseLike }).DB
    return db ?? null
  } catch {
    // خارج بيئة Cloudflare (next dev / next start على Node) لا يوجد ربط.
    return null
  }
}
