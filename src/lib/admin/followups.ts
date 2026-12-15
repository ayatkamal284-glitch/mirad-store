/**
 * سجل متابعة العميلات لمدة 4 أسابيع (برامج أونلاين، باكدجات، أو متابعة مستقلة).
 *
 * - كل سجل مرتبط برقم هاتف مُطبّع حتى تُجمع التجديدات لنفس العميلة.
 * - معزول لكل براند عبر brand_id في قاعدة البيانات.
 * - هذا الملف نقي (بدون واجهة) ليُستخدم في الصفحة والـ API.
 */

import type { BrandId } from "@/lib/brand/brand"

export const PROGRAM_TYPES = ["برنامج أونلاين", "باكدج", "متابعة مستقلة"] as const
export type ProgramType = (typeof PROGRAM_TYPES)[number]

export type FollowupHistoryEntry = {
  renewal: number
  weeks: number
  completedAt: string
  closingSent: boolean
}

export type FollowupRecord = {
  id: number | null
  brand_id: BrandId
  phone: string
  phone_normalized: string
  customer_name: string
  program_type: string
  program_name: string
  renewal_count: number
  weeks: [boolean, boolean, boolean, boolean]
  closing_sent: boolean
  closing_sent_at: string | null
  form_received: boolean
  inbody_received: boolean
  weekly_notes: Record<string, string>
  history: FollowupHistoryEntry[]
  updated_at?: string | null
}

export type FollowupRow = {
  id: number
  brand_id: string
  phone_normalized: string
  phone: string
  customer_name: string
  program_type: string
  program_name: string | null
  renewal_count: number
  week1: number | boolean
  week2: number | boolean
  week3: number | boolean
  week4: number | boolean
  closing_sent: number | boolean
  closing_sent_at: string | null
  form_received?: number | boolean
  inbody_received?: number | boolean
  weekly_notes?: Record<string, string> | null
  history?: FollowupHistoryEntry[] | null
  updated_at: string
}

const flag = (value: unknown): boolean => value === true || value === 1 || value === "1"

/** تطبيع رقم الهاتف: أرقام فقط ثم آخر 10 أرقام (مصر). */
export function normalizeFollowupPhone(phone: string): string {
  const digits = (phone ?? "").replace(/\D/g, "")
  return digits.slice(-10)
}

/** رقم واتساب العميلة بصيغة دولية إن أمكن، أو null. */
export function customerWhatsAppDigits(phone: string): string | null {
  const digits = (phone ?? "").replace(/\D/g, "")
  if (!digits) return null
  if (digits.startsWith("20") && digits.length >= 12) return digits
  if (digits.startsWith("0") && digits.length === 11) return `20${digits.slice(1)}`
  if (digits.length === 10) return `20${digits}`
  return null
}

export function rowToFollowup(row: FollowupRow): FollowupRecord {
  return {
    id: row.id,
    brand_id: row.brand_id === "dreyyoo" ? "dreyyoo" : "mirad",
    phone: row.phone,
    phone_normalized: row.phone_normalized,
    customer_name: row.customer_name,
    program_type: row.program_type,
    program_name: row.program_name ?? "",
    renewal_count: Number(row.renewal_count) || 1,
    weeks: [flag(row.week1), flag(row.week2), flag(row.week3), flag(row.week4)],
    closing_sent: flag(row.closing_sent),
    closing_sent_at: row.closing_sent_at,
    form_received: flag(row.form_received),
    inbody_received: flag(row.inbody_received),
    weekly_notes:
      row.weekly_notes && typeof row.weekly_notes === "object"
        ? (row.weekly_notes as Record<string, string>)
        : {},
    history: Array.isArray(row.history) ? (row.history as FollowupHistoryEntry[]) : [],
    updated_at: row.updated_at,
  }
}

export function weeksCompleted(record: Pick<FollowupRecord, "weeks">): number {
  return record.weeks.filter(Boolean).length
}

/** وصف عدد مرات المتابعة/التجديد لنفس العميلة. */
export function renewalLabel(count: number): string {
  if (count <= 1) return "أول مرة"
  if (count === 2) return "تجديد للمرة الثانية"
  if (count === 3) return "تجديد للمرة الثالثة"
  return `تجديد للمرة ${count}`
}

/**
 * نص بطاقة الشكر والرسالة الختامية.
 * الصيغة معتمدة حرفياً من الطلب مع تعبئة اسم العميلة.
 */
export function buildClosingMessage(customerName: string): string {
  const name = (customerName ?? "").trim() || "عميلة المتجر"
  return `شكراً لالتزامك خلال 4 أسابيع يا ${name}
النهاردة بنختم سوا 4 أسابيع من الالتزام والاهتمام بنفسك وروتينك.
خلال الفترة دي قدرتي تثبّتي خطوات بسيطة وواضحة فرقت في يومك وراحتك، وده أهم إنجاز حقيقي يستحق التقدير.
خطوتك الجاية بهدوء:
- تقدري تكمّلي على نفس الروتين اليومي عشان تحافظي على النتيجة اللي وصلتي لها.
- ولو حابة نجدد لـ 4 أسابيع جديدة بمتابعة أو نعدّل الروتين حسب احتياجك الحالي، ابعتيلي وهنرتب مع بعض الخطوة الجاية بكل بساطة.
فخورة بمتابعتك والتزامك، ودايماً موجودة لأي استفسار.`
}

/** الحمولة المرسلة للـ API. */
export function recordToPayload(record: FollowupRecord) {
  return {
    phone: record.phone,
    phone_normalized: record.phone_normalized,
    customer_name: record.customer_name,
    program_type: record.program_type,
    program_name: record.program_name,
    renewal_count: record.renewal_count,
    weeks: record.weeks,
    closing_sent: record.closing_sent,
    closing_sent_at: record.closing_sent_at,
    form_received: record.form_received,
    inbody_received: record.inbody_received,
    weekly_notes: record.weekly_notes,
    history: record.history,
  }
}
