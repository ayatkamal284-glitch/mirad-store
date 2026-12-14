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

export function isBlobConfigured(): boolean {
  if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) return true
  // مصادقة Vercel OIDC: يكفي ربط المتجر بالمشروع (BLOB_STORE_ID) مع توكن OIDC.
  return Boolean(
    process.env.BLOB_STORE_ID?.trim() && process.env.VERCEL_OIDC_TOKEN?.trim(),
  )
}

export function isAllowedType(type: string, allowed: readonly string[]): boolean {
  return allowed.includes(type)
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
