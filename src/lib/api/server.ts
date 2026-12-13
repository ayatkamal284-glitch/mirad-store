/**
 * أدوات مشتركة لمسارات الـ API.
 */
import { NextResponse } from "next/server"
import { DatabaseNotConfiguredError } from "@/lib/db/neon"

export function jsonOk<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status })
}

export function jsonError(message: string, status = 400): NextResponse {
  return NextResponse.json({ error: message }, { status })
}

/** يحوّل أخطاء قاعدة البيانات إلى ردود واضحة دون تسريب تفاصيل داخلية. */
export function apiError(error: unknown): NextResponse {
  if (error instanceof DatabaseNotConfiguredError) {
    return jsonError(error.message, 503)
  }
  console.error("[api]", error)
  const message = error instanceof Error ? error.message : "خطأ غير متوقع"
  if (/duplicate key|unique constraint/i.test(message)) {
    return jsonError("هذا السجل موجود بالفعل.", 409)
  }
  return jsonError("تعذّر تنفيذ الطلب. حاولي مرة أخرى.", 500)
}

export async function readJsonBody<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T
  } catch {
    return null
  }
}

export const RUNTIME_NODE = "nodejs" as const
