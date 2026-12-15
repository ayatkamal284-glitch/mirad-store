/**
 * تخزين الملفات على Vercel Blob.
 * - BLOB_READ_WRITE_TOKEN من بيئة Vercel.
 * - تحقق موحّد من النوع والحجم (5MB كحد أقصى).
 * - الروابط عامة صالحة للعرض في المتجر ولوحة التحكم.
 */
import { put } from "@vercel/blob"

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
] as const
export const ALLOWED_RECEIPT_TYPES = [...ALLOWED_IMAGE_TYPES, "application/pdf"] as const

/**
 * جاهزية Vercel Blob دون كشف أي سر:
 * - BLOB_READ_WRITE_TOKEN (الطريقة التقليدية)، أو
 * - Vercel OIDC: المخزن مربوط بالمشروع (BLOB_STORE_ID) مع توكن OIDC إما في
 *   متغير البيئة أو في ترويسة الطلب `x-vercel-oidc-token` (وهي الطريقة التي
 *   يعتمدها @vercel/blob أثناء التشغيل على Vercel). داخل Vercel تكون الترويسة
 *   متاحة لكل استدعاء دالة، لذا يكفي وجود BLOB_STORE_ID هناك.
 */
export function isBlobConfigured(request?: Request): boolean {
  if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) return true
  if (!process.env.BLOB_STORE_ID?.trim()) return false
  if (process.env.VERCEL_OIDC_TOKEN?.trim()) return true
  if (request?.headers.get("x-vercel-oidc-token")?.trim()) return true
  return Boolean(process.env.VERCEL)
}

export function isAllowedType(type: string, allowed: readonly string[]): boolean {
  return allowed.includes(type)
}

/**
 * يتحقق من توقيع الملف الفعلي (magic bytes) مقابل النوع المعلن،
 * لمنع رفع ملفات قابلة للتنفيذ باسم/نوع مزيّف.
 */
export function fileContentMatchesType(bytes: Uint8Array, declaredType: string): boolean {
  const startsWith = (...signature: number[]) =>
    signature.every((value, index) => bytes[index] === value)
  const ascii = (start: number, end: number) =>
    String.fromCharCode(...Array.from(bytes.slice(start, end)))

  switch (declaredType) {
    case "image/jpeg":
      return startsWith(0xff, 0xd8, 0xff)
    case "image/png":
      return startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)
    case "image/gif":
      return ascii(0, 6) === "GIF87a" || ascii(0, 6) === "GIF89a"
    case "image/webp":
      return ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP"
    case "image/avif":
      return ascii(4, 8) === "ftyp" && ["avif", "avis", "mif1"].includes(ascii(8, 12))
    case "application/pdf":
      return ascii(0, 5) === "%PDF-"
    default:
      return false
  }
}

export function extensionForType(type: string): string {
  if (type === "image/png") return "png"
  if (type === "image/webp") return "webp"
  if (type === "image/gif") return "gif"
  if (type === "image/avif") return "avif"
  if (type === "application/pdf") return "pdf"
  return "jpg"
}

export function sanitizeFileName(name: string): string {
  return (
    name
      .replace(/[^\w.\-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 80) || "file"
  )
}

export async function uploadToBlob(input: {
  pathname: string
  body: Buffer | Blob | File
  contentType?: string
}): Promise<{ url: string; pathname: string }> {
  if (!isBlobConfigured()) {
    throw new Error(
      "تخزين Vercel Blob غير مربوط: أضيفي BLOB_READ_WRITE_TOKEN أو اربطي المتجر عبر Vercel OIDC (BLOB_STORE_ID).",
    )
  }
  const blob = await put(input.pathname, input.body, {
    access: "public",
    addRandomSuffix: true,
    contentType: input.contentType,
  })
  return { url: blob.url, pathname: blob.pathname }
}
