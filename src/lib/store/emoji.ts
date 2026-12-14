/**
 * أدوات الإيموجي في المحرر المباشر:
 * - مجموعات جاهزة لمنتقي سريع.
 * - إخفاء الإيموجي في العرض فقط (دون مسح القيم المحفوظة في قاعدة البيانات).
 */

export type EmojiGroup = { label: string; emojis: string[] }

export const EMOJI_GROUPS: EmojiGroup[] = [
  {
    label: "طبيعة وعناية",
    emojis: ["🌿", "🍃", "🌱", "🪴", "🌸", "🌺", "🌼", "🌷", "🍯", "🧴", "🧼", "💧", "🫧", "☀️"],
  },
  {
    label: "قلوب وتقدير",
    emojis: ["💚", "🤍", "💛", "💫", "✨", "⭐", "🌟", "❤️", "🤎"],
  },
  {
    label: "هدايا وتجارة",
    emojis: ["🎁", "🎀", "🛍️", "🛒", "📦", "🚚", "💳", "🧾"],
  },
  {
    label: "علامات وتنبيهات",
    emojis: ["✅", "❌", "⚠️", "💬", "📋", "📌", "🔔", "🕒"],
  },
]

/** نطاقات رموز الإيموجي الشائعة (بما فيها المحوّلات والتركيبات). */
const EMOJI_PATTERN =
  /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{20E3}\u{E0020}-\u{E007F}]/gu

/** يحذف رموز الإيموجي من نص للعرض فقط — لا يُستخدم أبداً قبل الحفظ. */
export function stripEmoji(text: string): string {
  if (!text) return ""
  return text
    .replace(EMOJI_PATTERN, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/[ \t]+$/gm, "")
}

/** هل يحتوي النص على إيموجي؟ (للعرض التوضيحي في المحرر). */
export function hasEmoji(text: string): boolean {
  if (!text) return false
  const pattern =
    /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{20E3}\u{E0020}-\u{E007F}]/u
  return pattern.test(text)
}
