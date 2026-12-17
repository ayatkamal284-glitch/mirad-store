import type { MiradItem } from "./mirad"
import { getItemStock } from "./mirad"

export type RoutineCadence = "daily" | "weekly"

export function getRoutineCadence(item: MiradItem): RoutineCadence {
  if (item.section === "herbal-blends" || item.section === "care-snacks" || item.section === "online-programs") {
    return "daily"
  }
  const text = `${item.name} ${item.description ?? ""}`
  if (/يومي|يومياً|صباح|مساء|مشروب/.test(text)) return "daily"
  return "weekly"
}

export function getPrepChecklist(item: MiradItem): string[] {
  if (item.section === "herbal-blends" || item.section === "single-herbs") {
    return ["كوب أو إبريق نظيف", "ماء ساخن أو دافئ حسب الوصفة", "تحلية طبيعية حسب الرغبة (عناية يومية وليس علاجاً طبياً)"]
  }
  if (item.section === "care-snacks") {
    return ["جاهز للاستخدام المباشر", "حفظ في مكان جاف ومعتدل", "مناسب للروتين اليومي"]
  }
  if (item.section === "hair") {
    return ["وعاء غير معدني للتقليب", "ماء دافئ وفوطة قطنية", "الالتزام بالمدة المحددة للجلسة (عناية طبيعية)"]
  }
  if (item.section === "skin" || item.section === "body") {
    return ["بشرة نظيفة أو مبللة بماء دافئ", "فوطة ناعمة مخصصة", "تجربة بسيطة على جزء صغير أولاً"]
  }
  return ["تحضير مساحة هادئة ومريحة", "الالتزام بالخطوات الموضحة", "مناسب للروتين المنتظم"]
}

export function estimateWeeksSupply(section: MiradItem["section"], usesPerWeek: number): number {
  const safeUses = Math.max(1, Math.min(21, usesPerWeek))
  const totalUsesEstimate =
    section === "package" ? 18 :
    section === "hair" ? 10 :
    section === "herbal-blends" || section === "single-herbs" ? 21 :
    section === "care-snacks" ? 14 : 12
  return Math.max(1, Math.round(totalUsesEstimate / safeUses))
}

export function findClosestAlternative(current: MiradItem, allItems: MiradItem[]): MiradItem | null {
  const candidates = allItems.filter((candidate) => {
    if (candidate.id === current.id) return false
    if (candidate.availability === "hidden") return false
    const stock = getItemStock(candidate)
    return candidate.availability === "available" && stock > 0
  })
  if (candidates.length === 0) return null

  const sameSection = candidates.filter((c) => c.section === current.section)
  if (sameSection.length > 0) return sameSection[0]

  const sameCadence = candidates.filter((c) => getRoutineCadence(c) === getRoutineCadence(current))
  return sameCadence[0] ?? candidates[0]
}
