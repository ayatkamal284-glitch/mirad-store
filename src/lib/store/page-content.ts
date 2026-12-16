/**
 * محتوى صفحات المتجر القابل للتحرير من المحرر المباشر (Live Editor).
 *
 * التصدير الثابت لا يملك خادماً؛ لذلك تُحفظ النصوص في localStorage
 * وتقرأها مكوّنات صغيرة في صفحات المتجر، فينعكس التعديل فوراً دون
 * إعادة بناء. كل حقل له قيمة افتراضية من نص الصفحة الأصلي.
 */

import { useEffect, useState } from "react"
import { putJson } from "@/lib/api/client"
import { stripEmoji } from "@/lib/store/emoji"
import {
  BRAND_UPDATED_EVENT,
  brandScopedKey,
  getActiveBrand,
  type BrandId,
} from "@/lib/brand/brand"

export const PAGE_CONTENT_KEY = "mirad_page_content"
export const PAGE_CONTENT_UPDATED_EVENT = "mirad:page-content-updated"

export type PageKey = "home" | "products" | "packages" | "about" | "contact" | "policies" | "site" | "whatsapp" | "cart"

export type FieldRole = "eyebrow" | "title" | "body"

export type EditableField = {
  key: string
  label: string
  hint?: string
  multiline?: boolean
  role: FieldRole
  defaultValue: string
  /** عنوان مجموعة داخل الصفحة (لتنظيم الحقول بترتيب ظهورها في الموقع). */
  group?: string
  /** يقتصر الحقل على براندات معينة (فارغ = متاح للجميع). */
  brands?: BrandId[]
  /** نوع الحقل: نص عادي أو صورة (رابط/رفع مع معاينة). */
  kind?: "text" | "image"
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
        key: "storyEyebrow",
        label: "النص الفرعي فوق عنوان الحكاية",
        role: "body",
        defaultValue: "حكاية مِيرَاد",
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
        key: "storyImageUrl",
        label: "صورة قسم الحكاية (رابط أو رفع)",
        role: "body",
        kind: "image",
        defaultValue: "/images/mirad/sidr.jpg",
      },
      {
        key: "storyImageAlt",
        label: "نص بديل لصورة الحكاية",
        role: "body",
        defaultValue: "أعشاب طبيعية من مِيرَاد",
      },
      {
        key: "storyCta",
        label: "زر «اقرئي الحكاية»",
        role: "body",
        defaultValue: "اقرئي الحكاية كاملة",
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
      {
        key: "whyTitle",
        label: "قسم «ليه DrEyYoO؟»: العنوان",
        role: "title",
        group: "قسم ليه DrEyYoO؟",
        brands: ["dreyyoo"],
        defaultValue: "ليه DrEyYoO؟",
      },
      {
        key: "whyPoint1",
        label: "نقطة 1",
        role: "body",
        group: "قسم ليه DrEyYoO؟",
        brands: ["dreyyoo"],
        defaultValue: "طبيعي 100 بالمئة بدون كيماويات",
      },
      {
        key: "whyPoint2",
        label: "نقطة 2",
        role: "body",
        group: "قسم ليه DrEyYoO؟",
        brands: ["dreyyoo"],
        defaultValue: "تركيبات مصممة لاحتياج البنت اليومي",
      },
      {
        key: "whyPoint3",
        label: "نقطة 3",
        role: "body",
        group: "قسم ليه DrEyYoO؟",
        brands: ["dreyyoo"],
        defaultValue: "تحضير سهل في 10 دقايق",
      },
      {
        key: "whyPoint4",
        label: "نقطة 4",
        role: "body",
        group: "قسم ليه DrEyYoO؟",
        brands: ["dreyyoo"],
        defaultValue: "متابعة حقيقية في البرامج",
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
      {
        key: "availableBadge",
        label: "شارة: متوفر",
        role: "body",
        defaultValue: "متوفر",
      },
      {
        key: "outOfStockBadge",
        label: "شارة: نفذت الكمية",
        role: "body",
        defaultValue: "نفذت الكمية",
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
  {
    id: "site",
    label: "نصوص الموقع العامة",
    route: "/",
    description: "الهيدر، مزايا الرئيسية، الفوتر والسطر السفلي، وإعدادات العرض.",
    fields: [
      {
        key: "headerTagline",
        label: "سطر الشعار في الهيدر",
        role: "body",
        group: "الشريط العلوي والهيدر",
        defaultValue: "جمال من قلب الطبيعة",
      },
      { key: "navHome", label: "التنقل: الرئيسية", role: "body", group: "الشريط العلوي والهيدر", defaultValue: "الرئيسية" },
      { key: "navProducts", label: "التنقل: المنتجات", role: "body", group: "الشريط العلوي والهيدر", defaultValue: "المنتجات" },
      { key: "navPackages", label: "التنقل: الباكدجات", role: "body", group: "الشريط العلوي والهيدر", defaultValue: "الباكدجات" },
      { key: "navAbout", label: "التنقل: حكاية مِيرَاد", role: "body", group: "الشريط العلوي والهيدر", defaultValue: "حكاية مِيرَاد" },
      { key: "navContact", label: "التنقل: تواصل معنا", role: "body", group: "الشريط العلوي والهيدر", defaultValue: "تواصل معنا" },
      {
        key: "trustShipping",
        label: "شريط الثقة: الشحن",
        role: "body",
        group: "الصفحة الرئيسية",
        defaultValue: "شحن لكل محافظات مصر",
      },
      {
        key: "trustGifts",
        label: "شريط الثقة: الهدايا",
        role: "body",
        group: "الصفحة الرئيسية",
        defaultValue: "هدايا وكروت خصم داخل باكدجات مختارة",
      },
      {
        key: "trustSupport",
        label: "شريط الثقة: الدعم",
        role: "body",
        group: "الصفحة الرئيسية",
        defaultValue: "دعم عبر واتساب قبل وبعد الطلب",
      },
      {
        key: "value1Title",
        label: "ميزة 1: العنوان",
        role: "title",
        group: "الصفحة الرئيسية",
        defaultValue: "مكوّنات طبيعية",
      },
      {
        key: "value1Body",
        label: "ميزة 1: الوصف",
        role: "body",
        multiline: true,
        group: "الصفحة الرئيسية",
        defaultValue: "أعشاب وحنا وزيوت مختارة بعناية، بدون إضافات كيميائية قاسية.",
      },
      {
        key: "value2Title",
        label: "ميزة 2: العنوان",
        role: "title",
        group: "الصفحة الرئيسية",
        defaultValue: "روتين واضح",
      },
      {
        key: "value2Body",
        label: "ميزة 2: الوصف",
        role: "body",
        multiline: true,
        group: "الصفحة الرئيسية",
        defaultValue: "كروت استخدام ومتابعة مع الباكدجات لتعرفي خطوة بخطوة ماذا تفعلين.",
      },
      {
        key: "value3Title",
        label: "ميزة 3: العنوان",
        role: "title",
        group: "الصفحة الرئيسية",
        defaultValue: "عناية تشبهك",
      },
      {
        key: "value3Body",
        label: "ميزة 3: الوصف",
        role: "body",
        multiline: true,
        group: "الصفحة الرئيسية",
        defaultValue: "منتجات للشعر والبشرة والجسم، ولكل مرحلة من رحلة عنايتك.",
      },
      {
        key: "homeCtaProducts",
        label: "زر الرئيسية: المنتجات",
        role: "body",
        group: "الصفحة الرئيسية",
        defaultValue: "تسوّقي المنتجات",
      },
      {
        key: "homeCtaPackages",
        label: "زر الرئيسية: الباكدجات",
        role: "body",
        group: "الصفحة الرئيسية",
        defaultValue: "اكتشفي الباكدجات",
      },
      {
        key: "footerBrandLine",
        label: "سطر الشعار في الفوتر",
        role: "body",
        group: "الفوتر والسطر السفلي",
        defaultValue: "جمال من قلب الطبيعة",
      },
      {
        key: "footerAbout",
        label: "وصف الفوتر",
        role: "body",
        multiline: true,
        group: "الفوتر والسطر السفلي",
        defaultValue:
          "منتجات طبيعية وحنا وأعشاب وباكدجات عناية مختارة بعناية، لتمنحك روتيناً بسيطاً يشبهك.",
      },
      {
        key: "footerQuickTitle",
        label: "عنوان: روابط سريعة",
        role: "body",
        group: "الفوتر والسطر السفلي",
        defaultValue: "روابط سريعة",
      },
      {
        key: "footerSectionsTitle",
        label: "عنوان: أقسام العناية",
        role: "body",
        group: "الفوتر والسطر السفلي",
        defaultValue: "أقسام العناية",
      },
      {
        key: "footerContactTitle",
        label: "عنوان: تواصلي معنا",
        role: "body",
        group: "الفوتر والسطر السفلي",
        defaultValue: "تواصلي معنا",
      },
      {
        key: "footerRights",
        label: "السطر السفلي: حقوق النشر",
        role: "body",
        group: "الفوتر والسطر السفلي",
        defaultValue: "جميع الحقوق محفوظة.",
      },
      {
        key: "footerTagline",
        label: "السطر السفلي: صنع بحب…",
        role: "body",
        group: "الفوتر والسطر السفلي",
        defaultValue: "صنع بحب من قلب الطبيعة",
      },
      {
        key: "displayEmojis",
        label: "إظهار الإيموجي في العرض",
        role: "body",
        hint: "إخفاؤه لا يمسح أي إيموجي محفوظ في قاعدة البيانات.",
        group: "إعدادات العرض",
        defaultValue: "show",
      },
    ],
  },
  {
    id: "whatsapp",
    label: "قوالب رسائل واتساب",
    route: "/admin/orders/",
    description:
      "قوالب رسائل المتابعة لكل براند. المتغيرات المتاحة: {اسم_العميلة} {البرنامج} {رقم_الطلب} {رقم_الأسبوع}.",
    fields: [
      {
        key: "orderConfirmation",
        label: "تأكيد الطلب",
        role: "body",
        multiline: true,
        defaultValue:
          "أهلاً {اسم_العميلة}، تم استلام طلبك رقم {رقم_الطلب}. هنبدأ التجهيز ونتواصل معاكي عند الشحن.",
      },
      {
        key: "weeklyFollowup",
        label: "المتابعة الأسبوعية (الأسابيع 1-4)",
        role: "body",
        multiline: true,
        defaultValue:
          "أهلاً {اسم_العميلة}، ده متابعة الأسبوع {رقم_الأسبوع} من {البرنامج}. إزاي حاسة نفسك؟",
      },
      {
        key: "renewalReminder",
        label: "تذكير التجديد",
        role: "body",
        multiline: true,
        defaultValue:
          "أهلاً {اسم_العميلة}، خلصت جلسات {البرنامج}. تحبي نجدد لـ 4 أسابيع جديدة؟",
      },
      {
        key: "closingCard",
        label: "بطاقة الشكر",
        role: "body",
        multiline: true,
        defaultValue:
          "شكراً لالتزامك خلال 4 أسابيع يا {اسم_العميلة}. النهاردة بنختم سوا 4 أسابيع من الالتزام والاهتمام بنفسك وروتينك.",
      },
    ],
  },
  {
    id: "cart",
    label: "نصوص السلة",
    route: "/cart/",
    description: "نصوص واجهة السلة الواحدة عبر كل أشكال التخطيط.",
    fields: [
      {
        key: "emptyTitle",
        label: "عنوان السلة الفارغة",
        role: "title",
        defaultValue: "سلتك فارغة حالياً",
      },
      {
        key: "emptyBody",
        label: "وصف السلة الفارغة",
        role: "body",
        multiline: true,
        defaultValue:
          "ابدئي بتصفّح المنتجات أو الباكدجات، وأضيفي ما يناسب روتينك. كل ما تضيفينه يظهر هنا مع السعر والشحن تلقائياً.",
      },
      {
        key: "summaryTitle",
        label: "عنوان ملخص الطلب",
        role: "title",
        defaultValue: "ملخص الطلب",
      },
    ],
  },
]

export function getPageSchema(page: PageKey): PageSchema {
  return PAGE_CONTENT_SCHEMA.find((entry) => entry.id === page) ?? PAGE_CONTENT_SCHEMA[0]
}

/**
 * قيم افتراضية خاصة بالبراند (مفتاحها "page.field") تُستخدم فقط عند عدم وجود
 * نص محفوظ، حتى لا تظهر نصوص مِيرَاد داخل DrEyYoO.
 */
const BRAND_FIELD_DEFAULTS: Partial<Record<BrandId, Record<string, string>>> = {
  dreyyoo: {
    "site.headerTagline": "المشروبات العشبية والعناية الصحية",
    "site.navAbout": "حكاية DrEyYoO",
    "site.footerAbout":
      "مشروبات عشبية وعناية صحية مختارة، لتمنحك روتيناً طبيعياً بسيطاً يشبهك.",
    "site.footerTagline": "صحة من قلب الطبيعة",
    "site.trustShipping": "توصيل لكل محافظات مصر",
    "site.trustGifts": "مشروبات عشبية وأعشاب صحية مختارة",
    "site.trustSupport": "دعم عبر واتساب قبل وبعد الطلب",
    "site.value1Title": "مكوّنات طبيعية",
    "site.value1Body": "أعشاب ومكوّنات صحية مختارة بعناية، بدون إضافات قاسية.",
    "site.value2Title": "روتين صحي",
    "site.value2Body": "مشروبات وأعشاب ترافقك خطوة بخطوة في يومك.",
    "site.value3Title": "عناية تشبهك",
    "site.value3Body": "منتجات للمشروبات العشبية والعناية الصحية لكل احتياج.",
    "site.homeCtaProducts": "تسوقي المنتجات",
    "site.homeCtaPackages": "احجزي برنامجك",
    "home.heroEyebrow": "أعشاب طبيعية وعناية صحية",
    "home.heroTitle": "DrEyYoO",
    "home.heroHighlight": "توازنك الأنثوي يبدأ من كوباية",
    "home.heroDescription":
      "أعشاب طبيعية 100 بالمئة، تركيبات مصممة ليكي. لباور يومك، وروقان ليلك، وراحتك وقت البريود.",
    "home.storyTitle": "حكايتنا بدأت من كوباية",
    "home.storyBody":
      "DrEyYoO اتعمل عشان البنت تلاقي حل طبيعي واحد لكل يومها: كوباية الصبح للباور، وكوباية بالليل للروقان، وكوباية وقت البريود للراحة. روتين بسيط، طبيعي، ومصمم ليكي.",
    "home.storyEyebrow": "حكاية DrEyYoO",
    "home.storyImageUrl": "/images/dreyyoo/logo-dreyyoo.jpeg",
    "home.storyImageAlt": "DrEyYoO — مشروبات عشبية وعناية صحية",
    "home.storyCta": "اقرئي حكاية DrEyYoO",
    "home.contactBody":
      "فريق DrEyYoO موجود لمساعدتك في اختيار التركيبة أو البرنامج المناسب ليومك. تواصلي معنا على واتساب وسنرد عليك بأسرع وقت.",
    "about.heroTitle": "حكاية DrEyYoO",
    "about.heroDescription":
      "«DrEyYoO» علامة تهتم بالمشروبات العشبية والعناية الصحية: مكوّنات طبيعية، وصفات واضحة، وتفاصيل تحترمك.",
    "about.storyTitle": "حكايتنا بدأت من كوباية",
    "about.storyIntro":
      "DrEyYoO اتعمل عشان البنت تلاقي حل طبيعي واحد لكل يومها. كوباية الصبح للباور، وكوباية بالليل للروقان، وكوباية وقت البريود للراحة. احنا مؤمنين إن توازنك الأنثوي مش محتاج حلول معقدة، هو محتاج روتين بسيط، طبيعي، ومصمم ليكي.",
    "products.heading": "منتجات DrEyYoO",
    "products.intro":
      "تركيبات عشبية وأعشاب مفردة وعناية خارجية من DrEyYoO. اختاري القسم ثم تصفّحي الوزن والسعر والطعم وطريقة التحضير بالتفصيل.",
    "packages.heading": "باكدجات DrEyYoO",
    "packages.intro":
      "باكدجات موفرة وبرامج أونلاين من DrEyYoO، بمتابعة حقيقية وكروت استخدام تناسب احتياجك.",
    "contact.heading": "تواصلي مع DrEyYoO",
    "policies.heading": "الشحن والسياسات",
  },
}

/** القيمة الافتراضية الفعلية لحقل حسب البراند النشط. */
export function getFieldDefault(page: PageKey, field: string): string {
  const schemaDefault = getFieldSchema(page, field)?.defaultValue ?? ""
  const brandDefault = BRAND_FIELD_DEFAULTS[getActiveBrand()]?.[`${page}.${field}`]
  return brandDefault ?? schemaDefault
}

export function getFieldSchema(page: PageKey, field: string): EditableField | null {
  return getPageSchema(page).fields.find((entry) => entry.key === field) ?? null
}

/** مفتاح خيار إظهار/إخفاء الإيموجي في العرض (قيمته show أو hide). */
export const EMOJI_VISIBILITY_FIELD = "displayEmojis"

/**
 * ترتيب صفحات المحرر كما يظهر الموقع من أعلى لأسفل:
 * نصوص الموقع العامة (هيدر/فوتر) ثم صفحات المتجر.
 */
export function getOrderedPageSchemas(): PageSchema[] {
  const order: PageKey[] = ["site", "home", "products", "packages", "about", "contact", "policies"]
  return order
    .map((id) => PAGE_CONTENT_SCHEMA.find((entry) => entry.id === id))
    .filter((entry): entry is PageSchema => Boolean(entry))
}

export type PageContentMap = Record<string, Record<string, string>>

function isBrowser(): boolean {
  return typeof window !== "undefined"
}

export function readPageContent(): PageContentMap {
  if (!isBrowser()) return {}
  try {
    const raw = window.localStorage.getItem(brandScopedKey(PAGE_CONTENT_KEY))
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
    window.localStorage.setItem(brandScopedKey(PAGE_CONTENT_KEY), JSON.stringify(content))
    window.dispatchEvent(new Event(PAGE_CONTENT_UPDATED_EVENT))
  } catch {
    // تجاهل
  }
}

/** قيمة حقل واحدة: المحفوظة أو الافتراضية الفعلية للبراند النشط. */
export function getPageField(page: PageKey, field: string): string {
  const fallback = getFieldDefault(page, field)
  const saved = readPageContent()[page]?.[field]
  return typeof saved === "string" && saved.trim() ? saved : fallback
}

/** هل الإيموجي ظاهر في العرض؟ الإخفاء لا يمسح القيم المحفوظة. */
export function emojisVisible(): boolean {
  return readPageContent()["site"]?.[EMOJI_VISIBILITY_FIELD] !== "hide"
}

/** قيمة حقل جاهزة للعرض: تُخفي الإيموجي فقط إذا اختارت المديرة ذلك. */
export function getDisplayField(page: PageKey, field: string): string {
  const value = getPageField(page, field)
  if (field === EMOJI_VISIBILITY_FIELD || emojisVisible()) return value
  return stripEmoji(value)
}

/** استبدال متغيرات القالب مثل {اسم_العميلة} بقيمها مع إبقاء غير المعروف كما هو. */
export function renderTemplate(
  template: string,
  variables: Record<string, string>,
): string {
  return (template ?? "").replace(/\{([^{}]+)\}/g, (match, rawKey: string) => {
    const value = variables[rawKey.trim()]
    return value === undefined ? match : value
  })
}

export function getPageValues(page: PageKey): Record<string, string> {
  const schema = getPageSchema(page)
  const saved = readPageContent()[page] ?? {}
  const values: Record<string, string> = {}
  for (const field of schema.fields) {
    values[field.key] =
      typeof saved[field.key] === "string" && saved[field.key].trim()
        ? saved[field.key]
        : getFieldDefault(page, field.key)
  }
  return values
}

export type SaveResult = { ok: boolean; error: string | null }

const HISTORY_KEY = "mirad_page_content_history"
const HISTORY_LIMIT = 30

type HistoryEntry = { page: PageKey; field: string; value: string | null }

function readHistory(): HistoryEntry[] {
  if (!isBrowser()) return []
  try {
    const raw = window.localStorage.getItem(brandScopedKey(HISTORY_KEY))
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? (parsed as HistoryEntry[]) : []
  } catch {
    return []
  }
}

function writeHistory(entries: HistoryEntry[]): void {
  if (!isBrowser()) return
  try {
    window.localStorage.setItem(
      brandScopedKey(HISTORY_KEY),
      JSON.stringify(entries.slice(-HISTORY_LIMIT)),
    )
  } catch {
    // تجاهل
  }
}

/** هل يوجد حفظ سابق يمكن التراجع عنه للبراند النشط؟ */
export function hasUndoableChange(): boolean {
  return readHistory().length > 0
}

/**
 * تراجع عن آخر حفظ لحقل واحد: يستعيد القيمة السابقة (أو الافتراضية) ويحفظها
 * في قاعدة البيانات عبر نفس المسار المعزول. متاح لكل براند على حدة.
 */
export async function undoLastPageSave(): Promise<
  SaveResult & { page?: PageKey; field?: string }
> {
  const entries = readHistory()
  const entry = entries.pop()
  if (!entry) return { ok: false, error: "لا يوجد حفظ سابق للتراجع عنه." }
  writeHistory(entries)
  const value = entry.value ?? getFieldDefault(entry.page, entry.field)
  const result = await savePageField(entry.page, entry.field, value, {
    recordHistory: false,
  })
  return { ...result, page: entry.page, field: entry.field }
}

/**
 * حفظ حقل واحد فعلياً في Neon عبر /api/admin/page-content (ويُبطل الكاش هناك)،
 * مع تحديث محلي فوري. القيمة الافتراضية أو الفارغة تُعيد الحقل للأصل.
 */
export async function savePageField(
  page: PageKey,
  field: string,
  value: string,
  options: { recordHistory?: boolean } = {},
): Promise<SaveResult> {
  const schema = getFieldSchema(page, field)
  if (!schema) return { ok: false, error: "حقل غير معروف." }

  if (options.recordHistory !== false) {
    const previous = readPageContent()[page]?.[field] ?? null
    writeHistory([...readHistory(), { page, field, value: previous }])
  }

  const clean = typeof value === "string" ? value : ""
  const useDefault = !clean.trim() || clean === getFieldDefault(page, field)
  const content = readPageContent()
  const pageValues = { ...(content[page] ?? {}) }
  if (useDefault) delete pageValues[field]
  else pageValues[field] = clean
  content[page] = pageValues
  writePageContent(content)

  const brand = getActiveBrand()
  const result = await putJson<{ ok?: boolean; error?: string }>(
    "/api/admin/page-content",
    useDefault ? { page, field, reset: true, brand } : { page, field, value: clean, brand },
  )
  if (!result.ok) {
    return {
      ok: false,
      error:
        result.data?.error ??
        (result.status === 401
          ? "انتهت جلسة الدخول. أعيدي تسجيل الدخول ثم حاولي مجدداً."
          : "تعذّر حفظ النص في قاعدة البيانات. تحقّقي من الاتصال وحاولي مجدداً."),
    }
  }
  return { ok: true, error: null }
}

/** استعادة النص الافتراضي لحقل واحد (حذف التخصيص من قاعدة البيانات). */
export function resetPageField(page: PageKey, field: string): Promise<SaveResult> {
  return savePageField(page, field, getFieldDefault(page, field))
}

/** عدد الحقول المخصّصة في صفحة (للعرض في المحرر). */
export function countCustomFields(page: PageKey): number {
  const saved = readPageContent()[page] ?? {}
  return Object.values(saved).filter((value) => typeof value === "string" && value.trim()).length
}

/** حالة حقل تفاعلية في مكوّنات العميل. */
export function usePageField(page: PageKey, field: string): string {
  const [value, setValue] = useState(() => getFieldDefault(page, field))

  useEffect(() => {
    const sync = () => setValue(getDisplayField(page, field))
    sync()
    window.addEventListener(PAGE_CONTENT_UPDATED_EVENT, sync)
    window.addEventListener(BRAND_UPDATED_EVENT, sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener(PAGE_CONTENT_UPDATED_EVENT, sync)
      window.removeEventListener(BRAND_UPDATED_EVENT, sync)
      window.removeEventListener("storage", sync)
    }
  }, [page, field])

  return value
}

/** حالة تفاعلية لظهور الإيموجي — لمكونات لا تقرأ حقول الصفحات (مثل البنرات). */
export function useEmojisVisible(): boolean {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const sync = () => setVisible(emojisVisible())
    sync()
    window.addEventListener(PAGE_CONTENT_UPDATED_EVENT, sync)
    window.addEventListener(BRAND_UPDATED_EVENT, sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener(PAGE_CONTENT_UPDATED_EVENT, sync)
      window.removeEventListener(BRAND_UPDATED_EVENT, sync)
      window.removeEventListener("storage", sync)
    }
  }, [])

  return visible
}
