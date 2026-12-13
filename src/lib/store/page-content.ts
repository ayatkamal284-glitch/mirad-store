/**
 * محتوى صفحات المتجر القابل للتحرير من المحرر المباشر (Live Editor).
 *
 * التصدير الثابت لا يملك خادماً؛ لذلك تُحفظ النصوص في localStorage
 * وتقرأها مكوّنات صغيرة في صفحات المتجر، فينعكس التعديل فوراً دون
 * إعادة بناء. كل حقل له قيمة افتراضية من نص الصفحة الأصلي.
 */

import { useEffect, useState } from "react"
import { putJson } from "@/lib/api/client"

export const PAGE_CONTENT_KEY = "mirad_page_content"
export const PAGE_CONTENT_UPDATED_EVENT = "mirad:page-content-updated"

export type PageKey = "home" | "products" | "packages" | "about" | "contact" | "policies"

export type FieldRole = "eyebrow" | "title" | "body"

export type EditableField = {
  key: string
  label: string
  hint?: string
  multiline?: boolean
  role: FieldRole
  defaultValue: string
}

export type PageSchema = {
  id: PageKey
  label: string
  route: string
  description: string
  fields: EditableField[]
}

export const PAGE_CONTENT_SCHEMA: PageSchema[] = [
  {
    id: "home",
    label: "الرئيسية",
    route: "/",
    description: "واجهة المتجر، حكاية مِيرَاد، ودعوة التواصل.",
    fields: [
      {
        key: "heroEyebrow",
        label: "شارة أعلى الواجهة",
        role: "eyebrow",
        defaultValue: "عناية طبيعية 100% — صنع بحب في مصر",
      },
      { key: "heroTitle", label: "العنوان الرئيسي", role: "title", defaultValue: "استمدي جمالك" },
      {
        key: "heroHighlight",
        label: "السطر المميز (ذهبي)",
        role: "title",
        defaultValue: "من قلب الطبيعة",
      },
      {
        key: "heroDescription",
        label: "وصف الواجهة",
        role: "body",
        multiline: true,
        defaultValue:
          "في مِيرَاد نؤمن أن العناية الحقيقية تبدأ من مكوّنات بسيطة وصادقة. سدر، حناء، مشاط، أعشاب وزيوت طبيعية… وباكدجات جاهزة ترافقك خطوة بخطوة في روتين يشبهك.",
      },
      {
        key: "storyTitle",
        label: "عنوان قسم الحكاية",
        role: "title",
        defaultValue: "من اسم يعني العطاء… إلى روتين يليق بك",
      },
      {
        key: "storyBody",
        label: "نص قسم الحكاية",
        role: "body",
        multiline: true,
        defaultValue:
          "بدأت مِيرَاد من فكرة بسيطة: أن تجد كل امرأة عناية طبيعية صادقة، بمكوّنات مفهومة وطريقة استخدام واضحة. اسم «مِيرَاد» يحمل معنى العطاء والضيافة، وهو ما نقدّمه في كل عبوة: عطاء من الطبيعة، وضيافة في التفاصيل.",
      },
      {
        key: "contactTitle",
        label: "عنوان دعوة التواصل",
        role: "title",
        defaultValue: "محتاجة مساعدة في اختيار الأنسب؟",
      },
      {
        key: "contactBody",
        label: "نص دعوة التواصل",
        role: "body",
        multiline: true,
        defaultValue:
          "فريق مِيرَاد موجود لمساعدتك في اختيار المنتج أو الباكدج المناسب لشعرك وبشرتك. تواصلي معنا على واتساب وسنرد عليك بأسرع وقت.",
      },
    ],
  },
  {
    id: "products",
    label: "المنتجات",
    route: "/products/",
    description: "عنوان صفحة المنتجات والمقدمة.",
    fields: [
      {
        key: "heading",
        label: "عنوان الصفحة",
        role: "title",
        defaultValue: "منتجات العناية الطبيعية",
      },
      {
        key: "intro",
        label: "مقدمة الصفحة",
        role: "body",
        multiline: true,
        defaultValue:
          "منتجات طبيعية موزعة على ثلاثة أقسام: الشعر، البشرة، والجسم. اختاري القسم ثم تصفّحي الوزن/الحجم والسعر وطريقة الاستخدام بالتفصيل.",
      },
      {
        key: "packagesCtaTitle",
        label: "عنوان دعوة الباكدجات",
        role: "title",
        defaultValue: "محتارة من أين تبدئين؟",
      },
    ],
  },
  {
    id: "packages",
    label: "الباكدجات",
    route: "/packages/",
    description: "عنوان صفحة الباكدجات والمقدمة.",
    fields: [
      {
        key: "heading",
        label: "عنوان الصفحة",
        role: "title",
        defaultValue: "باكدجات مِيرَاد",
      },
      {
        key: "intro",
        label: "مقدمة الصفحة",
        role: "body",
        multiline: true,
        defaultValue:
          "مجموعات مستقلة عن المنتجات الفردية، كل واحدة مصممة لمرحلة واحتياج مختلف. تشمل كروت استخدام ومتابعة، وبعضها يضيف شحناً مجانياً وخصماً وهدية.",
      },
      {
        key: "productsCtaTitle",
        label: "عنوان دعوة المنتجات",
        role: "title",
        defaultValue: "تفضّلين الشراء الفردي؟",
      },
    ],
  },
  {
    id: "about",
    label: "حكاية البراند",
    route: "/about/",
    description: "واجهة الحكاية وأول فقرة من البداية.",
    fields: [
      {
        key: "heroTitle",
        label: "عنوان الواجهة",
        role: "title",
        defaultValue: "من اسم يعني العطاء… إلى عناية تشبهك",
      },
      {
        key: "heroDescription",
        label: "وصف الواجهة",
        role: "body",
        multiline: true,
        defaultValue:
          "«مِيرَاد» اسم يحمل معنى العطاء والضيافة. اخترناه لأننا نريد أن تكون كل عبوة تصل إليك عطاءً من الطبيعة، وضيافة في التفاصيل، وروتيناً بسيطاً يمنحك إحساساً حقيقياً بالعناية.",
      },
      {
        key: "storyTitle",
        label: "عنوان قسم البداية",
        role: "title",
        defaultValue: "كيف بدأت الحكاية؟",
      },
      {
        key: "storyIntro",
        label: "أول فقرة من الحكاية",
        role: "body",
        multiline: true,
        defaultValue:
          "بدأت مِيرَاد من ملاحظة بسيطة: كثير من النساء يبحثن عن عناية طبيعية، لكنهن يجدن إما منتجات غامضة المكوّنات، أو وصفات متفرقة بلا طريقة استخدام واضحة. كان السؤال: لماذا لا تكون هناك علامة تجمع الاثنين — مكوّنات طبيعية صادقة، وروتين مفهوم يمكن الالتزام به؟",
      },
      {
        key: "philosophyTitle",
        label: "عنوان الفلسفة",
        role: "title",
        defaultValue: "فلسفتنا في العناية",
      },
      {
        key: "philosophyBody",
        label: "نص الفلسفة",
        role: "body",
        multiline: true,
        defaultValue:
          "لا نعدك بمعجزة، بل بروتين طبيعي واضح. النتائج تختلف من شخص لآخر، لكن ما نضمنه هو الصدق في المكوّن، والوضوح في الخطوات، والاحترام في التعامل.",
      },
    ],
  },
  {
    id: "contact",
    label: "تواصل معنا",
    route: "/contact/",
    description: "عنوان صفحة التواصل والمقدمة.",
    fields: [
      {
        key: "heading",
        label: "عنوان الصفحة",
        role: "title",
        defaultValue: "تواصلي مع مِيرَاد",
      },
      {
        key: "intro",
        label: "مقدمة الصفحة",
        role: "body",
        multiline: true,
        defaultValue:
          "سواء كان لديك سؤال عن منتج، أو تحتاجين مساعدة في اختيار باكدج، أو متابعة طلب — اختاري القناة الأنسب لك وسنكون سعداء بالرد.",
      },
    ],
  },
  {
    id: "policies",
    label: "السياسات",
    route: "/policies/",
    description: "عنوان صفحة السياسات والمقدمة.",
    fields: [
      {
        key: "heading",
        label: "عنوان الصفحة",
        role: "title",
        defaultValue: "الشحن والسياسات",
      },
      {
        key: "intro",
        label: "مقدمة الصفحة",
        role: "body",
        multiline: true,
        defaultValue:
          "هنا تجدين تفاصيل الشحن داخل مصر، سياسة الاستبدال والإرجاع، وإجابات الأسئلة الشائعة — حتى تعرفي بالضبط ماذا تتوقعين قبل الطلب.",
      },
    ],
  },
]

export function getPageSchema(page: PageKey): PageSchema {
  return PAGE_CONTENT_SCHEMA.find((entry) => entry.id === page) ?? PAGE_CONTENT_SCHEMA[0]
}

export function getFieldSchema(page: PageKey, field: string): EditableField | null {
  return getPageSchema(page).fields.find((entry) => entry.key === field) ?? null
}

export type PageContentMap = Record<string, Record<string, string>>

function isBrowser(): boolean {
  return typeof window !== "undefined"
}

export function readPageContent(): PageContentMap {
  if (!isBrowser()) return {}
  try {
    const raw = window.localStorage.getItem(PAGE_CONTENT_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {}
    const result: PageContentMap = {}
    for (const [page, values] of Object.entries(parsed as Record<string, unknown>)) {
      if (!values || typeof values !== "object" || Array.isArray(values)) continue
      const clean: Record<string, string> = {}
      for (const [key, value] of Object.entries(values as Record<string, unknown>)) {
        if (typeof value === "string") clean[key] = value
      }
      result[page] = clean
    }
    return result
  } catch {
    return {}
  }
}

function writePageContent(content: PageContentMap): void {
  if (!isBrowser()) return
  try {
    window.localStorage.setItem(PAGE_CONTENT_KEY, JSON.stringify(content))
    window.dispatchEvent(new Event(PAGE_CONTENT_UPDATED_EVENT))
  } catch {
    // تجاهل
  }
}

/** قيمة حقل واحدة: المحفوظة أو الافتراضية من المخطط. */
export function getPageField(page: PageKey, field: string): string {
  const schema = getFieldSchema(page, field)
  const fallback = schema?.defaultValue ?? ""
  const saved = readPageContent()[page]?.[field]
  return typeof saved === "string" && saved.trim() ? saved : fallback
}

export function getPageValues(page: PageKey): Record<string, string> {
  const schema = getPageSchema(page)
  const saved = readPageContent()[page] ?? {}
  const values: Record<string, string> = {}
  for (const field of schema.fields) {
    values[field.key] =
      typeof saved[field.key] === "string" && saved[field.key].trim()
        ? saved[field.key]
        : field.defaultValue
  }
  return values
}

export function savePageValues(page: PageKey, values: Record<string, string>): void {
  const content = readPageContent()
  const schema = getPageSchema(page)
  const clean: Record<string, string> = {}
  for (const field of schema.fields) {
    const value = values[field.key]
    if (typeof value === "string" && value.trim() && value !== field.defaultValue) {
      clean[field.key] = value
    }
  }
  content[page] = clean
  writePageContent(content)
  void putJson("/api/admin/page-content", { page, values: clean })
}

export function resetPageValues(page: PageKey): void {
  const content = readPageContent()
  delete content[page]
  writePageContent(content)
  void putJson("/api/admin/page-content", { page, reset: true })
}

/** عدد الحقول المخصّصة في صفحة (للعرض في المحرر). */
export function countCustomFields(page: PageKey): number {
  const saved = readPageContent()[page] ?? {}
  return Object.values(saved).filter((value) => typeof value === "string" && value.trim()).length
}

/** حالة حقل تفاعلية في مكوّنات العميل. */
export function usePageField(page: PageKey, field: string): string {
  const fallback = getFieldSchema(page, field)?.defaultValue ?? ""
  const [value, setValue] = useState(fallback)

  useEffect(() => {
    const sync = () => setValue(getPageField(page, field))
    sync()
    window.addEventListener(PAGE_CONTENT_UPDATED_EVENT, sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener(PAGE_CONTENT_UPDATED_EVENT, sync)
      window.removeEventListener("storage", sync)
    }
  }, [page, field])

  return value
}
