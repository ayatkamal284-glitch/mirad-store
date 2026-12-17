import type { MiradItem } from "./mirad"

const BEGINNER_SECTIONS = new Set(["single-herbs", "herbal-blends", "care-snacks", "skin", "body"])

export function isBeginnerFriendly(item: MiradItem): boolean {
  if (item.section === "online-programs") return false
  if (BEGINNER_SECTIONS.has(item.section)) return true
  const text = `${item.name} ${item.description ?? ""}`
  return /سدر|حنة|حناء|مشاط|سهل|مبتدئ|روتين/.test(text)
}

export function getItemSuitabilityTags(item: MiradItem): string[] {
  switch (item.section) {
    case "hair":
      return ["روتين أسبوعي", "عناية طبيعية"]
    case "skin":
      return ["تفتيح ونضارة", "عناية لطيفة"]
    case "body":
      return ["تقشير ونعومة", "مناسب للهدايا"]
    case "package":
      return ["توفير أكبر", "مناسب للهدايا"]
    case "herbal-blends":
      return ["روتين يومي", "انتعاش وراحة"]
    case "single-herbs":
      return ["طبيعي 100%", "سهل التحضير"]
    case "care-snacks":
      return ["روتين يومي", "طعم مميز"]
    case "online-programs":
      return ["متابعة أونلاين", "خطة مخصّصة"]
    default:
      return ["عناية يومية"]
  }
}
