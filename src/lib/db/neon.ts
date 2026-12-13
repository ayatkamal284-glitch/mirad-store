/**
 * اتصال Neon Postgres من جهة الخادم فقط.
 *
 * - يقرأ DATABASE_URL أو POSTGRES_URL أو DATABASE_URL_UNPOOLED.
 * - لا يتصل عند الاستيراد: إذا لم تُضبط المتغيرات يعمل المتجر بالوضع المحلي
 *   (localStorage) بدل الانهيار.
 * - كل الاستعلامات مُعاملة (parameterized) لمنع SQL injection.
 */
import { neon, type NeonQueryFunction } from "@neondatabase/serverless"

export type SqlRow = Record<string, unknown>

let cachedClient: NeonQueryFunction<false, false> | null = null
let cachedUrl: string | null = null

export function getDatabaseUrl(): string | null {
  const url =
    process.env.DATABASE_URL ??
    process.env.POSTGRES_URL ??
    process.env.DATABASE_URL_UNPOOLED ??
    ""
  return url.trim() ? url.trim() : null
}

export function isDatabaseConfigured(): boolean {
  return getDatabaseUrl() !== null
}

function getClient(): NeonQueryFunction<false, false> | null {
  const url = getDatabaseUrl()
  if (!url) return null
  if (!cachedClient || cachedUrl !== url) {
    cachedClient = neon(url)
    cachedUrl = url
  }
  return cachedClient
}

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super("قاعدة البيانات غير مربوطة: أضيفي DATABASE_URL على Vercel.")
    this.name = "DatabaseNotConfiguredError"
  }
}

/** ينفّذ استعلاماً ويعيد الصفوف، أو يرمي DatabaseNotConfiguredError. */
export async function dbQuery<T = SqlRow>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  const sql = getClient()
  if (!sql) throw new DatabaseNotConfiguredError()
  const rows = await sql.query(text, params)
  return rows as T[]
}

/** صف واحد أو null. */
export async function dbQueryOne<T = SqlRow>(
  text: string,
  params: unknown[] = [],
): Promise<T | null> {
  const rows = await dbQuery<T>(text, params)
  return rows[0] ?? null
}

/** ينفّذ كتابة ويعيد الصفوف الناتجة (RETURNING). */
export async function dbMutate<T = SqlRow>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  return dbQuery<T>(text, params)
}

export const BRAND_ID = "mirad"
