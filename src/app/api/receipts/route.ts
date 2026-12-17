/**
 * POST /api/receipts
 * رفع إيصال الدفع إلى Vercel Blob وربطه بالطلب.
 * يقبل JSON: { order_number, data_url, file_name, content_type }
 * أو multipart/form-data: order_number + file
 * الحد الأقصى 5MB (صور أو PDF).
 */
import { apiError, jsonError, readJsonBody } from "@/lib/api/server"
import { dbMutate, isDatabaseConfigured } from "@/lib/db/runtime"
import {
  ALLOWED_RECEIPT_TYPES,
  MAX_UPLOAD_BYTES,
  extensionForType,
  fileContentMatchesType,
  isAllowedType,
  isBlobConfigured,
  sanitizeFileName,
  uploadToBlob,
} from "@/lib/storage/blob"
import { enforceRateLimit } from "@/lib/cache/rate-limit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 30

type Body = {
  order_number?: string
  customer_phone?: string
  data_url?: string
  file_name?: string
  content_type?: string
  brand_id?: string
}

const phoneDigits = (value: string): string => value.replace(/[^0-9]/g, "").slice(-10)

function parseDataUrl(dataUrl: string): { buffer: Buffer; contentType: string } | null {
  const match = dataUrl.match(/^data:([^;,]+);base64,(.+)$/s)
  if (!match) return null
  try {
    return { contentType: match[1], buffer: Buffer.from(match[2], "base64") }
  } catch {
    return null
  }
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return jsonError("قاعدة البيانات غير مربوطة على هذا النشر بعد.", 503)
  }

  const limited = await enforceRateLimit(request, "receipts", 150, 600)
  if (limited) return limited

  try {
    let orderNumber = ""
    let customerPhone = ""
    let buffer: Buffer | null = null
    let contentType = ""
    let fileName = "receipt"
    let brand: "mirad" | "dreyyoo" = "mirad"

    const requestType = request.headers.get("content-type") ?? ""
    if (requestType.includes("multipart/form-data")) {
      const form = await request.formData()
      orderNumber = String(form.get("order_number") ?? "").trim()
      customerPhone = String(form.get("customer_phone") ?? "").trim()
      brand = form.get("brand_id") === "dreyyoo" ? "dreyyoo" : "mirad"
      const file = form.get("file")
      if (file instanceof File) {
        buffer = Buffer.from(await file.arrayBuffer())
        contentType = file.type || "image/jpeg"
        fileName = file.name || "receipt"
      }
    } else {
      const body = await readJsonBody<Body>(request)
      orderNumber = (body?.order_number ?? "").trim()
      customerPhone = (body?.customer_phone ?? "").trim()
      brand = body?.brand_id === "dreyyoo" ? "dreyyoo" : "mirad"
      const parsed = body?.data_url ? parseDataUrl(body.data_url) : null
      if (parsed) {
        buffer = parsed.buffer
        contentType = body?.content_type || parsed.contentType
        fileName = body?.file_name || "receipt"
      }
    }

    if (!orderNumber) return jsonError("رقم الطلب مطلوب.")
    if (!buffer || buffer.length === 0) return jsonError("ملف الإيصال مطلوب.")
    if (buffer.length > MAX_UPLOAD_BYTES) return jsonError("حجم الإيصال أكبر من 5 ميجابايت.", 413)
    if (!isAllowedType(contentType, ALLOWED_RECEIPT_TYPES)) {
      return jsonError("نوع الإيصال غير مدعوم (صورة أو PDF فقط).")
    }
    if (!fileContentMatchesType(buffer, contentType)) {
      return jsonError("محتوى الإيصال لا يطابق نوعه المعلن.")
    }

    const order = await dbMutate<{ id: number; customer_phone: string | null }>(
      `SELECT id, customer_phone FROM orders WHERE brand_id = $2 AND order_number = $1 LIMIT 1`,
      [orderNumber, brand],
    )
    if (!order[0]) return jsonError("الطلب غير موجود.", 404)
    if (!customerPhone || phoneDigits(customerPhone) !== phoneDigits(order[0].customer_phone ?? "")) {
      return jsonError("رقم الهاتف لا يطابق بيانات الطلب.", 403)
    }

    const extension = extensionForType(contentType)
    const base = sanitizeFileName(fileName.replace(/\.[^.]+$/, "")) || "receipt"
    const pathname = `receipts/${brand}-${orderNumber}-${base}.${extension}`
    let storedUrl = ""
    if (isBlobConfigured(request)) {
      const blob = await uploadToBlob({
        pathname,
        body: buffer,
        contentType,
      })
      storedUrl = blob.url
    } else {
      if (buffer.length > 3_500_000) {
        return jsonError("حجم الإيصال كبير جداً (الحد الأقصى 3.5 ميجابايت).", 413)
      }
      storedUrl = `data:${contentType};base64,${buffer.toString("base64")}`
    }
    await dbMutate(
      `UPDATE orders SET receipt_url = $1, updated_at = datetime('now') WHERE brand_id = $3 AND order_number = $2`,
      [storedUrl, orderNumber, brand],
    )
    return Response.json({ ok: true, url: storedUrl, pathname })
  } catch (error) {
    return apiError(error)
  }
}
