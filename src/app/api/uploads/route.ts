/**
 * POST /api/uploads
 * رفع صور المنتجات والبانرات إلى Vercel Blob — Super Admin فقط.
 * multipart/form-data: file
 * الحد الأقصى 5MB، والأنواع: JPEG/PNG/WebP/GIF/AVIF.
 */
import { authorize } from "@/lib/auth/server"
import { apiError, jsonError } from "@/lib/api/server"
import {
  ALLOWED_IMAGE_TYPES,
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

export async function POST(request: Request) {
  const { response } = await authorize("manage_catalog", request)
  if (response) return response
  const limited = await enforceRateLimit(request, "uploads", 20, 600)
  if (limited) return limited
  if (!isBlobConfigured(request)) {
    return jsonError("تخزين Vercel Blob غير مربوط على هذا النشر بعد.", 503)
  }

  try {
    const form = await request.formData()
    const file = form.get("file")
    if (!(file instanceof File)) return jsonError("الملف مطلوب.")
    if (file.size === 0) return jsonError("الملف فارغ.")
    if (file.size > MAX_UPLOAD_BYTES) {
      return jsonError("حجم الملف أكبر من 5 ميجابايت.", 413)
    }
    if (!isAllowedType(file.type, ALLOWED_IMAGE_TYPES)) {
      return jsonError("نوع الملف غير مدعوم. استخدمي صورة JPEG أو PNG أو WebP أو GIF أو AVIF.")
    }

    const bytes = Buffer.from(await file.arrayBuffer())
    if (!fileContentMatchesType(bytes, file.type)) {
      return jsonError("محتوى الملف لا يطابق نوعه المعلن.")
    }

    const extension = extensionForType(file.type)
    const base = sanitizeFileName(file.name.replace(/\.[^.]+$/, "")) || "image"
    const blob = await uploadToBlob({
      pathname: `uploads/${Date.now()}-${base}.${extension}`,
      body: bytes,
      contentType: file.type,
    })
    return Response.json({
      ok: true,
      url: blob.url,
      pathname: blob.pathname,
      size: file.size,
      contentType: file.type,
    })
  } catch (error) {
    return apiError(error)
  }
}
