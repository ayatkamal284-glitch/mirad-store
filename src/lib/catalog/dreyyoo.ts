/**
 * كتالوج DrEyYoO الثابت — المشروبات العشبية والعناية الصحية.
 *
 * - منفصل تماماً عن كتالوج مِيرَاد: لا يشترك معه في معرّفات ولا أقسام.
 * - المعرّفات تبدأ من 201 حتى لا تتصادم مع مسارات مِيرَاد الثابتة.
 * - كل منتج قابل للتعديل الكامل من لوحة التحكم (يُحفظ كتخصيص في Neon).
 * - بدون إيموجي في الأسماء أو الأوصاف.
 */

import type { MiradItem, MiradSection } from "./mirad"

export const DREYYOO_LOGO = "/images/dreyyoo/logo-dreyyoo.jpeg"

/** طريقة التحضير العامة لقسم المشروبات العشبية. */
export const DREYYOO_PREPARATION =
  "ملعقة صغيرة + ماء مغلي + تغطية الكوب 7-10 دقايق + تصفية وشربها دافية."

/** طريقة البدء في البرامج الأونلاين. */
export const DREYYOO_PROGRAM_START =
  "بعد تأكيد الحجز، هبعتلك Google Form لتسجيل السن والوزن والطول والحالة الصحية + صورة InBody من أي صيدلية."

/** أقسام DrEyYoO المعروضة في صفحات المتجر. */
export const DREYYOO_SECTIONS: Array<{
  id: MiradSection
  title: string
  intro: string
  showPreparation?: boolean
}> = [
  {
    id: "herbal-blends",
    title: "المشروبات العشبية - تركيباتنا",
    intro:
      "تركيبات عشبية طبيعية مصممة ليومك: باور الصبح، روقان الليل، راحة وقت البريود، تعافٍ وهدوء.",
    showPreparation: true,
  },
  {
    id: "single-herbs",
    title: "أعشاب مفردة - على طريقتك",
    intro: "لو بتحبي تعملي تركيبتك بنفسك، أو تركزي على فايدة واحدة.",
    showPreparation: true,
  },
  {
    id: "care-snacks",
    title: "روتينك الخارجي",
    intro: "عناية من بره تكمل كوبايتك من جوه.",
  },
]

const DREYYOO_SECTION_IDS: MiradSection[] = [
  "herbal-blends",
  "single-herbs",
  "care-snacks",
  "online-programs",
]

export function isDreyyooSection(section: MiradSection | string): boolean {
  return DREYYOO_SECTION_IDS.includes(section as MiradSection)
}

const PREPARATION_STEP = `التحضير: ${DREYYOO_PREPARATION}`
const PROGRAM_START_STEP = `طريقة البدء: ${DREYYOO_PROGRAM_START}`

function herbalItem(input: {
  id: number
  slug: string
  name: string
  section?: MiradSection
  price?: number
  weightLabel?: string
  stock?: number
  description: string
  taste?: string
  suitableFor?: string
  benefits?: string[]
  ingredients?: string[]
  features?: string[]
  usage?: string[]
  usageCard?: string[]
  followUpCard?: string[]
}): MiradItem {
  const section = input.section ?? "herbal-blends"
  const weightLabel = input.weightLabel ?? "60 جرام"
  const price = input.price ?? 120
  const stock = input.stock ?? 50
  const unit = weightLabel.match(/\d+/)?.[0] ?? "unit"
  const isBlend = section === "herbal-blends"

  return {
    id: input.id,
    slug: input.slug,
    name: input.name,
    type: "product",
    section,
    tagline: input.taste ?? "",
    description: input.description,
    suitable_for: input.suitableFor ?? "",
    ingredients: input.ingredients ?? [],
    benefits: input.benefits ?? [],
    features: input.features ?? [weightLabel, "طبيعي 100 بالمئة", "تحضير سهل في 10 دقايق"],
    usage: input.usage ?? [PREPARATION_STEP],
    variants: [
      {
        id: `${input.slug}-${unit}`,
        label: weightLabel,
        price,
        compare_at_price: null,
        stock_quantity: stock,
        sku: `DREYYOO-${input.slug.toUpperCase()}-${unit}`,
      },
    ],
    image_url: DREYYOO_LOGO,
    availability: "available",
    is_featured: true,
    free_shipping: false,
    package_contents: [],
    usage_card:
      input.usageCard ??
      (isBlend
        ? ["ملعقة صغيرة لكل كوب.", "ماء مغلي وتغطية الكوب 7-10 دقايق.", "تصفية وشربها دافية."]
        : ["اقرئي طريقة الاستخدام في الوصف.", "استخدميه باعتدال.", "احفظيه في مكان جاف بعيداً عن الشمس."]),
    follow_up_card:
      input.followUpCard ??
      (isBlend
        ? [
            "كوباية واحدة إلى كوبين يومياً.",
            "احفظي العبوة مغلقة بعيداً عن الرطوبة.",
            "استشيري طبيبتك قبل الاستخدام المستمر أثناء الحمل أو الرضاعة.",
          ]
        : [
            "استشيري طبيبتك عند الاستخدام المستمر.",
            "احفظي المنتج مغلقاً بعيداً عن الرطوبة.",
            "أعيدي الطلب عند الحاجة.",
          ]),
    discount_card: null,
    gift: null,
  }
}

export const dreyyooItems: MiradItem[] = [
  herbalItem({
    id: 201,
    slug: "iqbal",
    name: "إقبال - التركيبة اليومية",
    description: "باور، تركيز، وهضم 10/10.",
    taste: "الطعم: نعناع فريش وسكارة طبيعية.",
    suitableFor: "بداية اليوم، الشغل والدراسة، بعد الأكل.",
    ingredients: ["نعناع فريش", "سكارة طبيعية"],
    benefits: ["باور وتركيز", "هضم مريح", "انتعاش ليومك"],
  }),
  herbalItem({
    id: 202,
    slug: "safa",
    name: "صفا - التركيبة المسائية",
    description: "روقان، استرخاء، ونوم هادي.",
    taste: "الطعم: ورد وفخامة، مزّ شوية.",
    suitableFor: "نهاية اليوم، فصلان من التوتر، نوم هادي.",
    ingredients: ["ورد", "أعشاب مسائية"],
    benefits: ["روقان واسترخاء", "نوم هادي", "تخفيف توتر اليوم"],
  }),
  herbalItem({
    id: 203,
    slug: "pinkie",
    name: "Pinkie - وقت البريود",
    description: "منقذ المغص والنفخة وقت البريود.",
    taste: "الطعم: ورد ويانسون نجمي، ناعم جداً.",
    suitableFor: "أول أيام البريود، المغص، النفخة، تقلب المزاج.",
    ingredients: ["ورد", "يانسون نجمي"],
    benefits: ["راحة من المغص", "تخفيف النفخة", "تهدئة تقلب المزاج"],
  }),
  herbalItem({
    id: 204,
    slug: "taafa",
    name: "تَعَافَى - للتعافي والمناعة",
    description: "للتعافي والمناعة والهضم. للبرد والقولون والانتفاخ.",
    taste: "تركيبة دافئة ومريحة.",
    suitableFor: "دور البرد، القولون، الانتفاخ، فترة التعافي.",
    benefits: ["دعم المناعة", "راحة للقولون", "تخفيف الانتفاخ"],
  }),
  herbalItem({
    id: 205,
    slug: "sakina",
    name: "السَكِينَة - لهدوء الأعصاب",
    description: "سكينة وهدوء، تخفيف التوتر والقلق، ومساعدة على نوم عميق.",
    taste: "تركيبة هادئة ومهدئة.",
    suitableFor: "التوتر والقلق، الأرق، الأيام المضغوطة.",
    benefits: ["هدوء الأعصاب", "تخفيف التوتر والقلق", "مساعدة على نوم عميق"],
  }),

  // ============================================================
  // الأعشاب المفردة — على طريقتك
  // ============================================================
  herbalItem({
    id: 206,
    slug: "chamomile",
    name: "بابونج",
    section: "single-herbs",
    price: 100,
    weightLabel: "50 جرام",
    description: "نوم واسترخاء وتهدئة المغص والقولون.",
    taste: "نوم واسترخاء وتهدئة.",
    ingredients: ["زهور البابونج المجففة"],
    benefits: ["مساعدة على النوم", "استرخاء", "تهدئة المغص والقولون"],
    features: [
      "الكمية تكفي: 11-14 كوب.",
      "50 جرام",
      "طبيعي 100 بالمئة",
    ],
  }),
  herbalItem({
    id: 207,
    slug: "rose",
    name: "ورد جوري",
    section: "single-herbs",
    price: 200,
    weightLabel: "20 جرام",
    description: "رفع المزاج، نضارة وتوريد البشرة، تخفيف آلام الدورة.",
    taste: "مزاج وبشرة ودورة.",
    ingredients: ["بتلات الورد الجوري المجففة"],
    benefits: ["رفع المزاج", "نضارة وتوريد البشرة", "تخفيف آلام الدورة"],
    features: [
      "الكمية تكفي: 12-15 كوب.",
      "20 جرام",
      "طبيعي 100 بالمئة",
    ],
  }),

  // ============================================================
  // روتينك الخارجي — العناية والسناكس
  // ============================================================
  herbalItem({
    id: 208,
    slug: "banouta-3in1",
    name: "بنوتة - 3 في 1",
    section: "care-snacks",
    price: 50,
    weightLabel: "30 جرام",
    description:
      "ميكس أعشاب طبيعي 100 بالمئة - 3 في 1: مضمضة (تنظيف سنان ولثة، نفس فريش)، حمام بخار للوجه (5-10 دقايق، فتح مسام ونعومة)، حمام بخار للمناطق الحساسة (بعد الدورة، تهدئة وترطيب). مناسب من 12 سنة ولكل الأعمار.",
    taste: "ميكس أعشاب طبيعي 3 في 1.",
    suitableFor: "مناسب من 12 سنة ولكل الأعمار.",
    ingredients: ["ميكس أعشاب طبيعي"],
    benefits: ["مضمضة للسنان واللثة", "حمام بخار للوجه", "تهدئة وترطيب للمناطق الحساسة"],
    features: ["30 جرام", "طبيعي 100 بالمئة", "مناسب من 12 سنة"],
    usage: [
      "مضمضة: تنظيف الأسنان واللثة وانتعاش النفس.",
      "حمام بخار للوجه: 5-10 دقايق لفتح المسام والنعومة.",
      "حمام بخار للمناطق الحساسة: بعد الدورة للتهدئة والترطيب.",
    ],
    usageCard: [
      "مضمضة: انقعي كمية صغيرة واستخدميها كغسول فم.",
      "حمام بخار للوجه: 5-10 دقايق.",
      "حمام بخار للمناطق الحساسة: بعد الدورة.",
    ],
    followUpCard: [
      "مناسب من 12 سنة ولكل الأعمار.",
      "لا تستخدمي الماء الساخن جداً.",
      "احفظي المنتج بعيداً عن الرطوبة.",
    ],
  }),
  herbalItem({
    id: 209,
    slug: "granola",
    name: "جرانولا",
    section: "care-snacks",
    price: 100,
    weightLabel: "عبوة",
    description: "سناك صحي، طاقة وشبع. مناسب مع يومك ومع برنامجك الغذائي.",
    taste: "سناك صحي بطاقة وشبع.",
    suitableFor: "مع يومك ومع برنامجك الغذائي.",
    benefits: ["سناك صحي", "طاقة وشبع"],
    features: ["سناك صحي", "طاقة وشبع", "مناسب لبرنامجك الغذائي"],
    usage: ["تناوليها كسناك مع يومك أو ضمن برنامجك الغذائي."],
    usageCard: ["تناوليها كسناك.", "مناسبة مع برنامجك الغذائي."],
    followUpCard: [
      "احفظيها مغلقة بعيداً عن الرطوبة.",
      "تأكدي من تاريخ الصلاحية على العبوة.",
    ],
  }),

  // ============================================================
  // الباكدجات الموفرة
  // ============================================================
  {
    id: 210,
    slug: "pkg-rose-chamomile",
    name: "باكدج ورد جوري + بابونج",
    type: "package",
    section: "package",
    tagline: "نوم وروقان + مزاج ونضارة.",
    description: "نوم وروقان + مزاج ونضارة.",
    suitable_for: "نوم أهدأ، مزاج أفضل، ونضارة للبشرة.",
    ingredients: [],
    benefits: ["نوم وروقان", "مزاج ونضارة"],
    features: ["ورد جوري 20 جرام + بابونج 50 جرام", "توفير 40 جنيه عن الشراء المنفرد"],
    usage: [PREPARATION_STEP],
    variants: [
      {
        id: "pkg-rose-chamomile-full",
        label: "الباكدج كامل",
        price: 260,
        compare_at_price: 300,
        stock_quantity: 20,
        sku: "DREYYOO-PKG-ROSE-CHAMOMILE",
      },
    ],
    image_url: DREYYOO_LOGO,
    availability: "available",
    is_featured: true,
    free_shipping: false,
    package_contents: ["ورد جوري 20 جرام", "بابونج 50 جرام"],
    usage_card: ["ملعقة صغيرة لكل كوب.", "ماء مغلي وتغطية 7-10 دقايق.", "تصفية وشرب دافئ."],
    follow_up_card: ["كوب مسائي للروقان.", "احفظي العبوة مغلقة بعيداً عن الرطوبة."],
    discount_card: null,
    gift: null,
  },
  {
    id: 211,
    slug: "pkg-balance-mini",
    name: "باكدج التوازن الأنثوي - النسخة المصغرة",
    type: "package",
    section: "package",
    tagline: "لو محتارة تبدأي بإيه، جربيهم كلهم.",
    description:
      "لو محتارة تبدأي بإيه، جربيهم كلهم. 4 منتجات 30 جرام لكل احتياج في يومك.",
    suitable_for: "بداية تجربة لكل احتياجات اليوم: يومي، مسائي، البريود، والنظافة الخارجية.",
    ingredients: [],
    benefits: ["تجربة كل التركيبات", "4 منتجات 30 جرام", "لكل احتياج في يومك"],
    features: ["4 منتجات 30 جرام", "صفا + إقبال + Pinkie + بنوتة"],
    usage: [PREPARATION_STEP],
    variants: [
      {
        id: "pkg-balance-mini-full",
        label: "الباكدج كامل",
        price: 225,
        compare_at_price: null,
        stock_quantity: 20,
        sku: "DREYYOO-PKG-BALANCE-MINI",
      },
    ],
    image_url: DREYYOO_LOGO,
    availability: "available",
    is_featured: true,
    free_shipping: false,
    package_contents: [
      "صفا 55 جنيه - مسائي",
      "إقبال 60 جنيه - يومي",
      "Pinkie 60 جنيه - وقت البريود",
      "بنوتة 50 جنيه - نظافة خارجية",
    ],
    usage_card: ["ملعقة صغيرة لكل كوب.", "ماء مغلي وتغطية 7-10 دقايق.", "تصفية وشرب دافئ."],
    follow_up_card: [
      "جربي كل كوباية في وقتها المناسب.",
      "احفظي العبوات مغلقة بعيداً عن الرطوبة.",
    ],
    discount_card: null,
    gift: null,
  },
]

// ============================================================
// البرامج الأونلاين (4 أسابيع)
// ============================================================

type ProgramInput = {
  id: number
  slug: string
  name: string
  tagline: string
  description: string
  suitableFor: string
  benefits: string[]
  features: string[]
  packageContents: string[]
  variants: MiradItem["variants"]
}

function program(input: ProgramInput): MiradItem {
  return {
    id: input.id,
    slug: input.slug,
    name: input.name,
    type: "package",
    section: "online-programs",
    tagline: input.tagline,
    description: input.description,
    suitable_for: input.suitableFor,
    ingredients: [],
    benefits: input.benefits,
    features: input.features,
    usage: [PROGRAM_START_STEP],
    variants: input.variants,
    image_url: DREYYOO_LOGO,
    availability: "available",
    is_featured: false,
    free_shipping: true,
    package_contents: input.packageContents,
    usage_card: [
      "احجزي البرنامج المناسبك وأضيفيه للسلة.",
      "أكملي بيانات الطلب والدفع.",
      "هبعتلك Google Form وطلب صورة InBody.",
    ],
    follow_up_card: [
      "المتابعة أونلاين لمدة 4 أسابيع.",
      "التزمي بالمواعيد الأسبوعية للمتابعة.",
      "استشيري طبيبتك قبل البدء إن كانت لديك حالة صحية.",
    ],
    discount_card: null,
    gift: null,
  }
}

export const dreyyooPrograms: MiradItem[] = [
  program({
    id: 212,
    slug: "program-integrated",
    name: "البرنامج المتكامل - تدريب + تغذية",
    tagline: "تدريب + تغذية بمتابعة أسبوعية.",
    description:
      "برنامج 4 أسابيع أونلاين يجمع التدريب والتغذية في خطة واحدة مصممة لجسمك ونمط حياتك.",
    suitableFor: "كل المستويات، تدريب في البيت أو الجيم.",
    benefits: ["خطة تدريب وتغذية", "حساب سعرات وبدائل", "متابعة أسبوعية"],
    features: ["4 أسابيع أونلاين", "متابعة أسبوعية", "بيت أو جيم"],
    packageContents: [
      "جدول تدريب بيت أو جيم",
      "نظام غذائي",
      "حساب سعرات",
      "بدائل أكل",
      "شرح تمارين",
      "متابعة أسبوعية",
    ],
    variants: [
      {
        id: "program-integrated-4w",
        label: "4 أسابيع",
        price: 500,
        compare_at_price: null,
        stock_quantity: 20,
        sku: "DREYYOO-PROGRAM-INTEGRATED",
      },
    ],
  }),
  program({
    id: 213,
    slug: "program-training",
    name: "برنامج التدريب بس",
    tagline: "3 أيام تمرين أسبوعياً بمتابعة.",
    description: "برنامج تدريب 4 أسابيع أونلاين مع شرح لكل تمرين ومتابعة حقيقية. العدد محدود جداً.",
    suitableFor: "لمن تريد التركيز على التدريب فقط.",
    benefits: ["شرح لكل تمرين", "3 أيام أسبوعياً", "متابعة طول فترة التمرين"],
    features: ["4 أسابيع أونلاين", "3 أيام في الأسبوع", "العدد محدود جداً"],
    packageContents: [
      "شرح لكل تمرين",
      "3 أيام في الأسبوع",
      "متابعة طول فترة التمرين",
      "العدد محدود جداً",
    ],
    variants: [
      {
        id: "program-training-4w",
        label: "4 أسابيع",
        price: 400,
        compare_at_price: null,
        stock_quantity: 10,
        sku: "DREYYOO-PROGRAM-TRAINING",
      },
    ],
  }),
  program({
    id: 214,
    slug: "program-nutrition",
    name: "برنامج التغذية بس",
    tagline: "نظام غذائي على مقاسك بمتابعة.",
    description:
      "برنامج تغذية 4 أسابيع أونلاين بمتابعة مرتين أسبوعياً. متاح أيضاً عرض 3 شهور.",
    suitableFor: "من تريد نظاماً غذائياً مناسباً لنمط حياتها.",
    benefits: ["حساب سعرات", "نظام غذائي وبدائل", "متابعة مرتين أسبوعياً"],
    features: ["4 أسابيع أونلاين", "عرض 3 شهور متاح", "مناسب لنمط حياتك"],
    packageContents: [
      "حساب سعرات",
      "نظام غذائي",
      "بدائل",
      "مناسب لنمط حياتك",
      "متابعة مرتين أسبوعياً",
      "عرض 3 شهور: 1000 جنيه بدل 1200 جنيه",
    ],
    variants: [
      {
        id: "program-nutrition-1m",
        label: "شهر واحد (4 أسابيع)",
        price: 400,
        compare_at_price: null,
        stock_quantity: 20,
        sku: "DREYYOO-PROGRAM-NUTRITION-1M",
      },
      {
        id: "program-nutrition-3m",
        label: "3 شهور",
        price: 1000,
        compare_at_price: 1200,
        stock_quantity: 20,
        sku: "DREYYOO-PROGRAM-NUTRITION-3M",
      },
    ],
  }),
]

// البرامج الأونلاين جزء من كتالوج DrEyYoO الموحّد (تظهر في المتجر واللوحة).
dreyyooItems.push(...dreyyooPrograms)

export const dreyyooProducts = dreyyooItems.filter((item) => item.type === "product")
export const dreyyooPackages = dreyyooItems.filter((item) => item.type === "package")

export function getDreyyooItem(idOrSlug: number | string): MiradItem | undefined {
  return dreyyooItems.find((item) => item.id === Number(idOrSlug) || item.slug === idOrSlug)
}
