/**
 * تعقيم الروابط القادمة من المحتوى/الإعدادات قبل وضعها في href أو src.
 * يمنع javascript: و data:text/html وغيرها من مخططات الحقن.
 */

const SAFE_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"])

export function safeUrl(
  value: string | null | undefined,
  options: { allowRelative?: boolean; allowDataImage?: boolean } = {},
): string {
  const raw = (value ?? "").trim()
  if (!raw) return ""

  if (options.allowDataImage && /^data:image\/(png|jpe?g|webp|gif|avif);base64,[a-z0-9+/=\s]+$/i.test(raw)) {
    return raw
  }

  const allowRelative = options.allowRelative !== false
  if (allowRelative && raw.startsWith("#")) return raw
  if (allowRelative && raw.startsWith("/") && !raw.startsWith("//")) return raw

  try {
    const url = new URL(raw)
    return SAFE_PROTOCOLS.has(url.protocol) ? url.toString() : ""
  } catch {
    return ""
  }
}

/** رابط تنقل آمن: http(s) أو مسار داخلي، ويرفض المخططات الخطرة. */
export function safeHref(value: string | null | undefined): string {
  const url = safeUrl(value)
  if (!url) return ""
  if (url.startsWith("/") || url.startsWith("#")) return url
  try {
    const parsed = new URL(url)
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? url : ""
  } catch {
    return ""
  }
}

/** رابط صورة آمن: http(s) أو مسار داخلي أو data:image مضغوطة. */
export function safeImageUrl(value: string | null | undefined): string {
  const raw = (value ?? "").trim()
  if (!raw) return ""
  if (/^data:image\//i.test(raw)) {
    return safeUrl(raw, { allowDataImage: true })
  }
  return safeHref(raw)
}
