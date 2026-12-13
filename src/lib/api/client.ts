/**
 * عميل الـ API من الواجهة.
 * - نفس الأصل افتراضياً (Vercel)، مع دعم NEXT_PUBLIC_API_BASE_URL عند الحاجة.
 * - لا يعطّل الواجهة عند فشل الشبكة: كل نتيجة تحمل status = 0.
 * - الكوكيز تُرسل تلقائياً same-origin لجلسة لوحة التحكم.
 */

export function apiUrl(path: string): string {
  const base = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "")
  return `${base}${path.startsWith("/") ? path : `/${path}`}`
}

export type JsonResult<T> = {
  ok: boolean
  status: number
  data: T | null
}

/** طلب JSON كامل مع الحالة والبيانات. */
export async function requestJson<T>(
  path: string,
  init: RequestInit = {},
): Promise<JsonResult<T>> {
  if (typeof window === "undefined") return { ok: false, status: 0, data: null }
  try {
    const response = await fetch(apiUrl(path), {
      credentials: "same-origin",
      ...init,
      headers: {
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...(init.headers ?? {}),
      },
    })
    let data: T | null = null
    try {
      data = (await response.json()) as T
    } catch {
      data = null
    }
    return { ok: response.ok, status: response.status, data }
  } catch {
    return { ok: false, status: 0, data: null }
  }
}

export function getJson<T>(path: string): Promise<JsonResult<T>> {
  return requestJson<T>(path, { method: "GET" })
}

export function postJsonResult<T>(path: string, body: unknown): Promise<JsonResult<T>> {
  return requestJson<T>(path, { method: "POST", body: JSON.stringify(body) })
}

export function putJson<T>(path: string, body: unknown): Promise<JsonResult<T>> {
  return requestJson<T>(path, { method: "PUT", body: JSON.stringify(body) })
}

/** توافق قديم: true عند نجاح الطلب فقط. */
export async function postJson(path: string, body: unknown): Promise<boolean> {
  const result = await postJsonResult(path, body)
  return result.ok
}

/** رفع ملف إلى Vercel Blob عبر /api/uploads (يتطلب جلسة مشرفة). */
export async function uploadImage(
  file: File,
): Promise<{ ok: boolean; url?: string; error?: string }> {
  if (typeof window === "undefined") return { ok: false, error: "يتطلب متصفحاً." }
  try {
    const form = new FormData()
    form.append("file", file)
    const response = await fetch(apiUrl("/api/uploads"), {
      method: "POST",
      body: form,
      credentials: "same-origin",
    })
    const data = (await response.json().catch(() => null)) as
      | { url?: string; error?: string }
      | null
    if (!response.ok) return { ok: false, error: data?.error ?? "تعذّر رفع الصورة." }
    return { ok: true, url: data?.url }
  } catch {
    return { ok: false, error: "تعذّر الاتصال بالخادم." }
  }
}
