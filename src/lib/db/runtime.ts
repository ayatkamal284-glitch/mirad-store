/**
 * طبقة البيانات وقت التشغيل على Cloudflare D1 (`env.DB` / mirad-db).
 *
 * - تحل محل اتصال Neon السابق بنفس الواجهة (dbQuery / dbMutate / dbTransaction)
 *   فلا تتغيّر بقية الملفات.
 * - تُترجم الاستعلامات المكتوبة بصيغة Postgres ($1 و now() و ::jsonb ...)
 *   إلى صيغة SQLite التي يفهمها D1.
 * - المعاملات تُطبَّع (boolean إلى 0/1، والكائنات إلى JSON نصي).
 * - أعمدة JSON تُفك إلى كائنات عند القراءة كما كانت تعود من Postgres.
 * - خارج بيئة Cloudflare (بناء أو بيئة Node بلا ربط) تُرمى
 *   DatabaseNotConfiguredError بهدوء.
 */
import { getCloudflareContext } from "@opennextjs/cloudflare"

export type SqlRow = Record<string, unknown>

export const BRAND_ID = "mirad"

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super("تعذّر الاتصال بخدمة المتجر الآن.")
    this.name = "DatabaseNotConfiguredError"
  }
}

/** أعمدة تحمل JSON نصياً في SQLite وتُعاد كائنات كما في Postgres. */
const JSON_COLUMNS = new Set([
  "value_json",
  "order_numbers",
  "history",
  "weekly_notes",
  "slides",
  "metadata",
])

function translateSql(text: string): string {
  return text
    // $1 → ?1 (SQLite يدعم المعاملات المرقّمة بنفس ترتيب المعاملات)
    .replace(/\$(\d+)/g, "?$1")
    // now() بصيغة ISO لتتوافق مع التواريخ المخزنة من التطبيق
    .replace(/now\(\)/gi, "strftime('%Y-%m-%dT%H:%M:%fZ','now')")
    .replace(/::jsonb/gi, "")
    .replace(/::integer/gi, "")
    .replace(/::int/gi, "")
    .replace(/::text/gi, "")
    .replace(/\bGREATEST\s*\(/gi, "MAX(")
}

function normalizeParam(value: unknown): unknown {
  if (value === undefined) return null
  if (typeof value === "boolean") return value ? 1 : 0
  if (value instanceof Date) return value.toISOString()
  if (value !== null && typeof value === "object") return JSON.stringify(value)
  return value
}

function decodeRow<T>(row: Record<string, unknown>): T {
  const result: Record<string, unknown> = { ...row }
  for (const [key, value] of Object.entries(result)) {
    if (typeof value !== "string") continue
    if (!key.endsWith("_json") && !JSON_COLUMNS.has(key)) continue
    const trimmed = value.trim()
    if (!trimmed || (trimmed[0] !== "{" && trimmed[0] !== "[" && trimmed[0] !== '"')) continue
    try {
      result[key] = JSON.parse(trimmed)
    } catch {
      // قيمة ليست JSON صالحاً: تبقى نصاً كما هي
    }
  }
  return result as T
}

function dbSync(): unknown {
  const context = getCloudflareContext()
  return (context.env as unknown as { DB?: unknown }).DB
}

export function isDatabaseConfigured(): boolean {
  try {
    return Boolean(dbSync())
  } catch {
    return false
  }
}

async function dbAsync() {
  const context = await getCloudflareContext({ async: true })
  const db = (context.env as unknown as { DB?: import("./d1").D1DatabaseLike }).DB
  if (!db) throw new DatabaseNotConfiguredError()
  return db
}

export async function dbQuery<T = SqlRow>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  const db = await dbAsync()
  const statement = db.prepare(translateSql(text)).bind(...params.map(normalizeParam))
  const result = await statement.all<Record<string, unknown>>()
  return (result.results ?? []).map((row) => decodeRow<T>(row))
}

export async function dbQueryOne<T = SqlRow>(
  text: string,
  params: unknown[] = [],
): Promise<T | null> {
  const rows = await dbQuery<T>(text, params)
  return rows[0] ?? null
}

export async function dbMutate<T = SqlRow>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  return dbQuery<T>(text, params)
}

/**
 * ينفّذ عدة استعلامات في دفعة واحدة ذرّية على D1.
 * تُستخدم لحفظ الطلب وبنوده معاً: إما الكل أو لا شيء.
 */
export async function dbTransaction<T = SqlRow>(
  queries: Array<{ text: string; params?: unknown[] }>,
): Promise<T[][]> {
  const db = await dbAsync()
  const statements = queries.map((query) =>
    db.prepare(translateSql(query.text)).bind(...(query.params ?? []).map(normalizeParam)),
  )
  const results = await db.batch<Record<string, unknown>>(statements)
  return results.map((result) => (result.results ?? []).map((row) => decodeRow<T>(row)))
}

/** لم يعد هناك رابط اتصال نصي: البيانات عبر ربط D1. */
export function getDatabaseUrl(): string | null {
  return isDatabaseConfigured() ? "d1://mirad-db" : null
}
