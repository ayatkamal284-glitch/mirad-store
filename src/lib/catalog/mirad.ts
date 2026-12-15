/**
 * كتالوج مِيرَاد الموحّد — بيانات ثابتة معتمدة للعرض في الموقع الثابت.
 * جميع العناصر تحمل هوية مِيرَاد، والأسعار بالجنيه المصري (ج).
 * يمكن لاحقاً استبدال المصدر بقراءة من D1 دون تغيير الواجهة.
 */

export type MiradSection =
  | "hair"
  | "skin"
  | "body"
  | "package"
  // أقسام DrEyYoO (لا تُستخدم في كتالوج مِيرَاد الثابت)
  | "herbal-blends"
  | "single-herbs"
  | "care-snacks"
  | "online-programs"
export type MiradItemType = "product" | "package"
export type ItemAvailability = "available" | "out_of_stock" | "hidden"

export type MiradVariant = {
  /** معرّف ثابت داخل العنصر */
  id: string
  /** الوزن/الحجم كما يظهر للعميلة */
  label: string
  price: number
  compare_at_price: number | null
  stock_quantity: number
  sku: string
}

export type MiradReview = {
  id: number
  itemId: number
  name: string
  rating: 1 | 2 | 3 | 4 | 5
  comment: string
  date: string
  isFeatured: boolean
}

export type MiradItem = {
  id: number
  slug: string
  name: string
  type: MiradItemType
  section: MiradSection
  tagline: string
  description: string
  suitable_for: string
  ingredients: string[]
  benefits: string[]
  features: string[]
  usage: string[]
  variants: MiradVariant[]
  image_url: string
  /** حتى 10 صور للمنتج/الباكدج؛ الأولى هي الصورة الأساسية. */
  image_urls?: string[]
  availability: ItemAvailability
  is_featured: boolean
  free_shipping: boolean
  package_contents: string[]
  /** مراجع منتجات حقيقية داخل نفس البراند (لحساب صحة تسعير الباكدج). */
  package_item_ids?: number[]
  usage_card: string[]
  follow_up_card: string[]
  discount_card: string | null
  gift: string | null
}

const LOGO = "/images/mirad/logo-mirad.jpg"

export const miradItems: MiradItem[] = [
  // ============================================================
  // قسم العناية بالشعر — 7 منتجات
  // ============================================================
  {
    id: 1,
    slug: "sidr",
    name: "السدر",
    type: "product",
    section: "hair",
    tagline: "نعومة من الطبيعة لفروة صحية وشعر أقوى",
    description:
      "سدر مصري مطحون ناعم، يُستخدم لغسيل الشعر وتنظيف فروة الرأس بعمق دون مواد كيميائية قاسية. يمنح الشعر لمعاناً طبيعياً ويخفف الدهون والتراكمات، ويُعد بديلاً طبيعياً لطيفاً للشامبو.",
    suitable_for:
      "جميع أنواع الشعر، وخاصة الشعر الدهني والذي يعاني من التساقط أو القشرة أو فقدان الحيوية.",
    ingredients: ["أوراق السدر المصرية المطحونة"],
    benefits: [
      "ينظّف فروة الرأس بعمق ويزيل التراكمات والدهون",
      "يقوّي بصيلات الشعر ويقلل التساقط",
      "يمنح الشعر نعومة ولمعاناً طبيعياً",
      "يخفف القشرة والحكة ويهدّئ الفروة",
    ],
    features: ["طحن ناعم سهل الاستخدام", "بدون إضافات كيميائية", "مناسب للاستخدام الأسبوعي"],
    usage: [
      "خذي 3–4 ملاعق من السدر في وعاء مناسب.",
      "أضيفي الماء الدافئ تدريجياً واخلطي حتى تتكوّن عجينة ناعمة كالزبادي.",
      "أضيفي ملعقة صغيرة من زيت جوز الهند أو الزيتون للترطيب (اختياري).",
      "وزّعي الخليط على فروة الرأس والشعر من الجذور حتى الأطراف.",
      "اتركيه 30–45 دقيقة، ثم اغسليه بالماء الفاتر.",
      "كرّري مرة واحدة أسبوعياً للحصول على أفضل نتيجة.",
    ],
    variants: [
      { id: "sidr-125", label: "125 جم", price: 185, compare_at_price: null, stock_quantity: 60, sku: "MIRAD-SIDR-125" },
      { id: "sidr-200", label: "200 جم", price: 300, compare_at_price: null, stock_quantity: 45, sku: "MIRAD-SIDR-200" },
      { id: "sidr-300", label: "300 جم", price: 450, compare_at_price: null, stock_quantity: 30, sku: "MIRAD-SIDR-300" },
    ],
    image_url: "/images/mirad/sidr.jpg",
    availability: "available",
    is_featured: true,
    free_shipping: false,
    package_contents: [],
    usage_card: [
      "الكمية: 3–4 ملاعق لكل استخدام.",
      "الماء: دافئ وليس مغلياً.",
      "المدة: 30–45 دقيقة على الشعر.",
      "التكرار: مرة أسبوعياً.",
    ],
    follow_up_card: [],
    discount_card: null,
    gift: null,
  },
  {
    id: 2,
    slug: "natural-henna",
    name: "الحناء الطبيعية",
    type: "product",
    section: "hair",
    tagline: "لون دافئ وتغذية عميقة من الطبيعة",
    description:
      "حناء طبيعية ناعمة خالية من الإضافات الكيميائية، تمنح الشعر لوناً بنياً دافئاً متجانساً مع تغذية عميقة للفروة. تُستخدم أيضاً لتقوية الشعر وتقليل التقصف ومنحه كثافة ولمعاناً.",
    suitable_for: "جميع أنواع الشعر، ولمن ترغب في لون طبيعي أو تغذية إضافية للشعر.",
    ingredients: ["مسحوق أوراق الحناء الطبيعية"],
    benefits: [
      "تلوّن الشعر بلون بني طبيعي متجانس",
      "تقوّي الشعر وتقلل التقصف",
      "تغذّي الفروة وتهدّئها",
      "بديل طبيعي لطيف للصبغات الكيميائية",
    ],
    features: ["لون طبيعي متجانس", "طحن ناعم وسهل الخلط", "مناسبة للشعر والجسم"],
    usage: [
      "اخلطي الحناء مع ماء دافئ أو منقوع أعشاب حتى تصبح عجينة ناعمة.",
      "أضيفي ملعقة زيت للترطيب واتركي الخليط 30 دقيقة قبل الاستخدام.",
      "وزّعي على الشعر الجاف أو الرطب وغطّيه بالكامل.",
      "اتركي الخليط 1–3 ساعات حسب درجة اللون المطلوبة.",
      "اغسلي الشعر جيداً بالبلسم والماء الفاتر.",
    ],
    variants: [
      { id: "henna-125", label: "125 جم", price: 125, compare_at_price: null, stock_quantity: 80, sku: "MIRAD-HENNA-125" },
      { id: "henna-200", label: "200 جم", price: 200, compare_at_price: null, stock_quantity: 60, sku: "MIRAD-HENNA-200" },
      { id: "henna-300", label: "300 جم", price: 300, compare_at_price: null, stock_quantity: 40, sku: "MIRAD-HENNA-300" },
    ],
    image_url: LOGO,
    availability: "available",
    is_featured: true,
    free_shipping: false,
    package_contents: [],
    usage_card: [
      "الخلط: ماء دافئ أو منقوع أعشاب.",
      "التحضير: اتركي العجينة 30 دقيقة.",
      "المدة: 1–3 ساعات حسب اللون.",
      "الغسل: بلسم ثم ماء فاتر.",
    ],
    follow_up_card: [],
    discount_card: null,
    gift: null,
  },
  {
    id: 3,
    slug: "brown-mashat",
    name: "المشاط البني",
    type: "product",
    section: "hair",
    tagline: "خلطة أعشاب لتنعيم الشعر ودعم كثافته",
    description:
      "مشاط بني مطحون من أعشاب مختارة، يساعد على تنعيم الشعر وتغذية فروة الرأس وتقليل التساقط. يُستخدم كحمام زيت أو كخلطة غسيل أسبوعية ضمن الروتين الطبيعي.",
    suitable_for: "الشعر الجاف والمتشابك، والشعر الذي يحتاج إلى تنعيم وتغذية إضافية.",
    ingredients: ["المشاط البني المطحون", "أعشاب طبيعية مختارة"],
    benefits: [
      "ينعّم الشعر ويقلل التشابك",
      "يغذّي الفروة ويقوّي الجذور",
      "يقلل التساقط ويدعم كثافة الشعر",
      "رائحة أعشاب طبيعية مهدئة",
    ],
    features: ["خلطة أعشاب متوازنة", "مناسبة للاستخدام الأسبوعي", "طحن ناعم"],
    usage: [
      "اخلطي المشاط مع ماء دافئ لعمل عجينة ناعمة.",
      "أضيفي القليل من الزيت الدافئ واخلطي جيداً.",
      "طبّقي على الشعر من الجذور حتى الأطراف.",
      "غطّي الشعر واتركي الخليط 45–60 دقيقة.",
      "اغسلي بالماء الفاتر ثم الشامبو الطبيعي.",
    ],
    variants: [
      { id: "mashat-brown-125", label: "125 جم", price: 280, compare_at_price: null, stock_quantity: 50, sku: "MIRAD-MASHAT-BROWN-125" },
      { id: "mashat-brown-200", label: "200 جم", price: 450, compare_at_price: null, stock_quantity: 35, sku: "MIRAD-MASHAT-BROWN-200" },
      { id: "mashat-brown-300", label: "300 جم", price: 675, compare_at_price: null, stock_quantity: 20, sku: "MIRAD-MASHAT-BROWN-300" },
    ],
    image_url: LOGO,
    availability: "available",
    is_featured: true,
    free_shipping: false,
    package_contents: [],
    usage_card: [
      "الخلط: ماء دافئ + زيت دافئ.",
      "المدة: 45–60 دقيقة.",
      "التكرار: مرة أسبوعياً.",
      "الغسل: ماء فاتر وشامبو طبيعي.",
    ],
    follow_up_card: [],
    discount_card: null,
    gift: null,
  },
  {
    id: 4,
    slug: "green-mashat",
    name: "المشاط الأخضر",
    type: "product",
    section: "hair",
    tagline: "أعشاب غنية لكثافة ولمعان طبيعي",
    description:
      "مشاط أخضر مطحون، خلطة أعشاب غنية بالعناصر الطبيعية التي تنظّف الفروة وتغذّي الشعر وتمنحه كثافة ولمعاناً. خيار مثالي لروتين طبيعي متكامل.",
    suitable_for: "الشعر الدهني والمتوسط الكثافة، ولمن تبحث عن لمعان وقوة طبيعية.",
    ingredients: ["المشاط الأخضر المطحون", "أعشاب طبيعية"],
    benefits: [
      "ينظّف الفروة ويقلل الدهون",
      "يدعم كثافة الشعر",
      "يقلل القشرة والحكة",
      "يمنح لمعاناً طبيعياً",
    ],
    features: ["عرض خاص بخصم 15%", "عبوة 300 جم", "خلطة أعشاب مركزة"],
    usage: [
      "اخلطي كمية مناسبة من المشاط الأخضر مع ماء دافئ.",
      "أضيفي زيتاً مناسباً واتركي الخليط 15 دقيقة.",
      "وزّعي على الشعر وغطّيه لمدة 45 دقيقة.",
      "اغسلي جيداً بالماء الفاتر.",
    ],
    variants: [
      {
        id: "mashat-green-300",
        label: "300 جم",
        price: 380,
        compare_at_price: 450,
        stock_quantity: 25,
        sku: "MIRAD-MASHAT-GREEN-300",
      },
    ],
    image_url: "/images/mirad/mashat-green.webp",
    availability: "available",
    is_featured: false,
    free_shipping: false,
    package_contents: [],
    usage_card: ["المدة: 45 دقيقة.", "الخلط: ماء دافئ + زيت.", "العرض: خصم 15% على عبوة 300 جم."],
    follow_up_card: [],
    discount_card: null,
    gift: null,
  },
  {
    id: 5,
    slug: "herb-crown",
    name: "تاج الأعشاب",
    type: "product",
    section: "hair",
    tagline: "خلطة أعشاب مركّزة لتحفيز الفروة ودعم النمو",
    description:
      "خلطة أعشاب مركّزة للعناية بفروة الرأس، تُستخدم كحمام بخار أو منقوع أو خلطة زيت. تساعد على تحفيز الدورة الدموية ودعم نمو الشعر وتهدئة القشرة.",
    suitable_for: "فروة الرأس المجهدة، والشعر الذي يحتاج إلى تحفيز ودعم للنمو.",
    ingredients: ["خلطة أعشاب مجففة مختارة"],
    benefits: [
      "تحفّز الدورة الدموية في الفروة",
      "تدعم نمو الشعر وتقلل التساقط",
      "تهدّئ القشرة والحكة",
      "تمنح إحساساً بالانتعاش",
    ],
    features: ["ثلاث طرق استخدام", "مناسبة للفروة الحساسة", "خلطة مركّزة"],
    usage: [
      "كحمام أعشاب: اغلي ملعقة كبيرة في لتر ماء، اتركيه يبرد قليلاً ثم اسكبي على الشعر بعد الغسل ودلّكي الفروة.",
      "كمنقوع زيتي: انقعي ملعقتين في زيت دافئ لمدة 24 ساعة، صفّي، واستخدمي الزيت 2–3 مرات أسبوعياً.",
      "كخلطة: اخلطي ملعقة مع ماء ورد أو زبادي، طبّقي على الفروة 30 دقيقة ثم اغسلي.",
    ],
    variants: [
      { id: "crown-50", label: "50 جم", price: 90, compare_at_price: null, stock_quantity: 70, sku: "MIRAD-CROWN-50" },
      { id: "crown-100", label: "100 جم", price: 150, compare_at_price: null, stock_quantity: 50, sku: "MIRAD-CROWN-100" },
    ],
    image_url: LOGO,
    availability: "available",
    is_featured: false,
    free_shipping: false,
    package_contents: [],
    usage_card: [
      "الطريقة الأولى: حمام أعشاب دافئ على الفروة.",
      "الطريقة الثانية: منقوع زيتي لمدة 24 ساعة.",
      "الطريقة الثالثة: خلطة مع ماء ورد أو زبادي 30 دقيقة.",
    ],
    follow_up_card: [],
    discount_card: null,
    gift: null,
  },
  {
    id: 6,
    slug: "wahiba-oil",
    name: "زيت وهيبة",
    type: "product",
    section: "hair",
    tagline: "تغذية مركّزة ولمعان صحي دون ثقل",
    description:
      "زيت طبيعي مركّز للعناية بالشعر، يغذّي البصيلات ويرطّب الأطراف ويمنح لمعاناً صحياً دون ثقل أو دهنية زائدة. مناسب للاستخدام قبل الغسل أو كحمام زيت مسائي.",
    suitable_for: "جميع أنواع الشعر، وخاصة الأطراف الجافة والشعر الباهت.",
    ingredients: ["زيوت طبيعية مركّزة"],
    benefits: [
      "يغذّي فروة الرأس والبصيلات",
      "يرطّب الأطراف الجافة ويقلل التقصف",
      "يدعم كثافة الشعر ولمعانه",
      "خفيف وسهل الامتصاص",
    ],
    features: ["عبوة 30 مل", "قوام خفيف", "رائحة طبيعية هادئة"],
    usage: [
      "ضعي بضع قطرات على فروة الرأس.",
      "دلّكي بلطف بأطراف أصابعك لمدة 5 دقائق.",
      "وزّعي الباقي على أطراف الشعر.",
      "اتركيه ساعتين أو ليلة كاملة ثم اغسلي.",
    ],
    variants: [
      { id: "oil-30", label: "30 مل", price: 150, compare_at_price: null, stock_quantity: 90, sku: "MIRAD-OIL-30" },
    ],
    image_url: "/images/mirad/zait.jpg",
    availability: "available",
    is_featured: true,
    free_shipping: false,
    package_contents: [],
    usage_card: ["الكمية: بضع قطرات.", "التدليك: 5 دقائق على الفروة.", "المدة: ساعتان أو ليلة كاملة."],
    follow_up_card: [],
    discount_card: null,
    gift: null,
  },
  {
    id: 7,
    slug: "juzur",
    name: "جذور",
    type: "product",
    section: "hair",
    tagline: "خلطة الجذور المصرية لدعم الكثافة",
    description:
      "أعشاب الجذور المصرية، خلطة تقليدية لدعم كثافة الشعر وتقليل التساقط. تُستخدم كغسول عشبي أو منقوع زيتي ضمن روتين العناية الأسبوعي.",
    suitable_for: "الشعر الخفيف والمتساقط، ولمن تبحث عن خلطة أعشاب تقليدية.",
    ingredients: ["خلطة أعشاب الجذور المصرية"],
    benefits: [
      "تدعم كثافة الشعر",
      "تقلل التساقط",
      "تنشّط فروة الرأس",
      "مناسبة للاستخدام الأسبوعي",
    ],
    features: ["عبوة 10 جم", "خلطة تقليدية", "طريقتان للاستخدام"],
    usage: [
      "كغسول: انقعي ملعقة كبيرة في كوب ماء مغلي لمدة 15 دقيقة، صفّي، واستخدمي الماء على الشعر بعد الغسل مع تدليك الفروة.",
      "كمنقوع زيتي: أضيفي ملعقة إلى زيت دافئ واتركيه 3 أيام، صفّي واستخدميه 2–3 مرات أسبوعياً.",
    ],
    variants: [
      { id: "juzur-10", label: "10 جم", price: 60, compare_at_price: null, stock_quantity: 100, sku: "MIRAD-JUZUR-10" },
    ],
    image_url: "/images/mirad/jodour.jpg",
    availability: "available",
    is_featured: false,
    free_shipping: false,
    package_contents: [],
    usage_card: ["كغسول: منقوع 15 دقيقة.", "كزيت: نقع 3 أيام ثم تصفية.", "التكرار: 2–3 مرات أسبوعياً."],
    follow_up_card: [],
    discount_card: null,
    gift: null,
  },

  // ============================================================
  // قسم العناية بالبشرة — منتج واحد
  // ============================================================
  {
    id: 8,
    slug: "guasha",
    name: "جواشا للوجه",
    type: "product",
    section: "skin",
    tagline: "تدليك لطيف لإشراقة وانتفاخ أقل",
    description:
      "جواشا طبيعية للوجه، أداة تدليك تساعد على تنشيط الدورة الدموية وتخفيف الانتفاخ وتحسين مظهر البشرة. تُستخدم مع السيروم أو الزيت لتعزيز الامتصاص.",
    suitable_for: "جميع أنواع البشرة، ولمن ترغب في روتين تدليك منزلي بسيط.",
    ingredients: ["حجر الجواشا الطبيعي"],
    benefits: [
      "تنشّط الدورة الدموية وتضفي إشراقة",
      "تساعد على تخفيف الانتفاخ",
      "تدعم امتصاص السيروم",
      "مناسبة لجميع أنواع البشرة",
    ],
    features: ["قطعة واحدة", "سهلة التنظيف", "مناسبة للاستخدام اليومي"],
    usage: [
      "نظّفي الوجه وضعي سيروم أو زيتاً خفيفاً.",
      "ابدئي من منتصف الوجه للخارج بحركات لطيفة.",
      "مرّري الأداة على الفك والوجنتين والجبهة.",
      "استخدميها 5–10 دقائق ثم أزيلي البقايا.",
    ],
    variants: [
      { id: "guasha-1", label: "قطعة واحدة", price: 500, compare_at_price: null, stock_quantity: 0, sku: "MIRAD-GUASHA-1" },
    ],
    image_url: LOGO,
    availability: "out_of_stock",
    is_featured: false,
    free_shipping: false,
    package_contents: [],
    usage_card: ["المدة: 5–10 دقائق.", "الاتجاه: من المنتصف للخارج.", "مع سيروم أو زيت خفيف."],
    follow_up_card: [],
    discount_card: null,
    gift: null,
  },

  // ============================================================
  // قسم العناية بالجسم — منتج واحد
  // ============================================================
  {
    id: 9,
    slug: "egyptian-sifla",
    name: "الصقلة المصرية",
    type: "product",
    section: "body",
    tagline: "تقشير طبيعي ونعومة برائحة منعشة",
    description:
      "خلطة الصقلة المصرية التقليدية، مقشّر طبيعي للجسم بمكونات عشبية تمنح البشرة نظافة عميقة ونعومة ورائحة منعشة. مثالية للاستخدام قبل المناسبات أو ضمن روتين أسبوعي.",
    suitable_for: "جميع أنواع البشرة، وخاصة البشرة الباهتة أو الجافة.",
    ingredients: ["الورد المجفف", "الريحان", "اليانسون", "السوس", "أعشاب طبيعية"],
    benefits: [
      "تقشّر خلايا الجلد الميتة",
      "تمنح البشرة نعومة ونظافة عميقة",
      "رائحة عشبية منعشة",
      "تحضّر البشرة للترطيب",
    ],
    features: ["مكونات عشبية", "عبوتان 30/80 جم", "مناسبة للاستخدام الأسبوعي"],
    usage: [
      "اخلطي كمية من الصقلة مع ماء دافئ حتى تصبح عجينة.",
      "وزّعيها على الجسم بحركات دائرية لطيفة.",
      "اتركيها 10–15 دقيقة.",
      "اغسلي الجسم بالماء الفاتر ثم رطّبي.",
    ],
    variants: [
      { id: "sifla-30", label: "30 جم", price: 70, compare_at_price: null, stock_quantity: 55, sku: "MIRAD-SIFLA-30" },
      { id: "sifla-80", label: "80 جم", price: 120, compare_at_price: null, stock_quantity: 35, sku: "MIRAD-SIFLA-80" },
    ],
    image_url: "/images/mirad/sigala.jpg",
    availability: "available",
    is_featured: false,
    free_shipping: false,
    package_contents: [],
    usage_card: ["المدة: 10–15 دقيقة.", "الحركة: دائرية لطيفة.", "بعدها: غسل وترطيب."],
    follow_up_card: [],
    discount_card: null,
    gift: null,
  },

  // ============================================================
  // الباكدجات — 4 باكدجات مستقلة
  // ============================================================
  {
    id: 10,
    slug: "nino-bundle",
    name: "باكدج نينو",
    type: "package",
    section: "package",
    tagline: "بداية مثالية لروتين شعر طبيعي",
    description:
      "باكدج نينو للعناية الأولى بالشعر، يجمع أساسيات الروتين الطبيعي في مجموعة واحدة. مناسب لمن تبدأ رحلتها مع العناية الطبيعية وتريد خطة واضحة وبسيطة.",
    suitable_for: "المبتدئات في الروتين الطبيعي، والشعر الخفيف إلى المتوسط.",
    ingredients: [],
    benefits: [
      "روتين متكامل للمبتدئات",
      "مكونات طبيعية مختارة",
      "كارت استخدام واضح",
      "قيمة أفضل من شراء المنتجات منفردة",
    ],
    features: ["يشمل كارت طريقة الاستخدام", "مناسب لشهر تقريباً", "الشحن يُحسب عند الطلب"],
    usage: [
      "ابدئي بغسيل الشعر بالسدر مرة أسبوعياً.",
      "استخدمي الحناء كل 3–4 أسابيع للون والتغذية.",
      "دلّكي زيت وهيبة على الفروة قبل الغسل.",
      "تابعي النتيجة لمدة 6 أسابيع.",
    ],
    variants: [
      { id: "nino-bundle", label: "الباكدج كامل", price: 635, compare_at_price: null, stock_quantity: 20, sku: "MIRAD-PKG-NINO" },
    ],
    image_url: LOGO,
    availability: "available",
    is_featured: true,
    free_shipping: false,
    package_contents: ["سدر 125 جم", "حناء 125 جم", "زيت وهيبة 30 مل", "كارت طريقة الاستخدام"],
    usage_card: [
      "الأسبوع 1–2: غسيل بالسدر مرة أسبوعياً.",
      "الأسبوع 3: استخدام الحناء للون والتغذية.",
      "قبل كل غسل: تدليك زيت وهيبة 30 دقيقة.",
    ],
    follow_up_card: [],
    discount_card: null,
    gift: null,
  },
  {
    id: 11,
    slug: "dalal-bundle",
    name: "باكدج الدلال",
    type: "package",
    section: "package",
    tagline: "عناية متكاملة للشعر والبشرة",
    description:
      "باكدج الدلال عناية متكاملة للشعر والبشرة، بمكونات مختارة تمنحك إحساساً بالدلال والاهتمام. مجموعة متوازنة تجمع أساسيات العناية الأسبوعية في باكدج واحد.",
    suitable_for: "من تريد روتين عناية متكامل للشعر والبشرة في مجموعة واحدة.",
    ingredients: [],
    benefits: [
      "عناية متكاملة للشعر والبشرة",
      "مكونات طبيعية مختارة",
      "كروت استخدام ومتابعة",
      "قيمة مميزة مقابل الشراء المنفرد",
    ],
    features: ["يشمل كارت استخدام وكارت متابعة", "مناسب لروتين أسبوعي", "تغليف بعناية"],
    usage: [
      "خصّصي يومين أسبوعياً للعناية بالشعر.",
      "استخدمي السدر أو المشاط بالتناوب.",
      "دلّكي زيت وهيبة قبل الغسل.",
      "استخدمي الصقلة المصرية للجسم مرة أسبوعياً.",
    ],
    variants: [
      { id: "dalal-bundle", label: "الباكدج كامل", price: 1170, compare_at_price: null, stock_quantity: 15, sku: "MIRAD-PKG-DALAL" },
    ],
    image_url: "/images/mirad/sigala.jpg",
    availability: "available",
    is_featured: true,
    free_shipping: false,
    package_contents: [
      "سدر 200 جم",
      "مشاط بني 125 جم",
      "زيت وهيبة 30 مل",
      "الصقلة المصرية 30 جم",
      "كارت طريقة الاستخدام",
      "كارت المتابعة والنصائح",
    ],
    usage_card: [
      "الشعر: سدر أسبوعياً + مشاط كل أسبوعين.",
      "الزيت: تدليك قبل الغسل.",
      "الجسم: الصقلة مرة أسبوعياً.",
    ],
    follow_up_card: [
      "تابعي النتيجة كل أسبوعين.",
      "قلّلي الحرارة والشد على الشعر.",
      "اشربي ماء كافياً ونامي جيداً.",
    ],
    discount_card: null,
    gift: null,
  },
  {
    id: 12,
    slug: "fakhama-bundle",
    name: "باكدج الفخامة",
    type: "package",
    section: "package",
    tagline: "تجربة عناية راقية مع شحن مجاني وهدية",
    description:
      "باكدج الفخامة، تجربة عناية راقية تجمع أقوى منتجات مِيرَاد في مجموعة واحدة. يشمل شحناً مجانياً لأي مكان في مصر، وكارت خصم 10% على الطلب القادم، وهدية من اختيارك.",
    suitable_for: "من تريد تجربة العناية الكاملة بأفضل قيمة، وللإهداء أيضاً.",
    ingredients: [],
    benefits: [
      "أقوى منتجات مِيرَاد في باكدج واحد",
      "شحن مجاني لأي مكان في مصر",
      "خصم 10% على الطلب القادم",
      "هدية من اختيارك",
    ],
    features: ["شحن مجاني", "كارت خصم 10%", "هدية من اختيارك", "كروت استخدام ومتابعة"],
    usage: [
      "ابدئي بالسدر لتنظيف الفروة أسبوعياً.",
      "استخدمي المشاط البني كل أسبوعين للتنعيم.",
      "دلّكي زيت وهيبة قبل الغسل.",
      "استخدمي جواشا للوجه مع السيروم.",
      "خصّصي جلسة صقلة للجسم أسبوعياً.",
    ],
    variants: [
      { id: "fakhama-bundle", label: "الباكدج كامل", price: 1130, compare_at_price: null, stock_quantity: 10, sku: "MIRAD-PKG-FAKHAMA" },
    ],
    image_url: "/images/mirad/logo-mirad.jpg",
    availability: "available",
    is_featured: true,
    free_shipping: true,
    package_contents: [
      "سدر 300 جم",
      "مشاط بني 200 جم",
      "زيت وهيبة 30 مل",
      "جواشا للوجه",
      "الصقلة المصرية 80 جم",
      "كارت الاستخدام",
      "كارت المتابعة والنصائح",
      "كارت خصم 10% على الطلب القادم",
      "هدية من اختيارك",
    ],
    usage_card: [
      "الشعر: سدر أسبوعياً + مشاط كل أسبوعين.",
      "الوجه: جواشا 5–10 دقائق مع السيروم.",
      "الجسم: صقلة أسبوعياً ثم ترطيب.",
    ],
    follow_up_card: [
      "استخدمي كارت الخصم في طلبك القادم.",
      "تابعي النتيجة شهراً كاملاً.",
      "احفظي الهدية للاستخدام حسب تعليماتها.",
    ],
    discount_card: "خصم 10% على الطلب القادم — الكود داخل الباكدج.",
    gift: "هدية من اختيارك داخل الباكدج.",
  },
  {
    id: 13,
    slug: "queen-bundle",
    name: "باكدج الملكة",
    type: "package",
    section: "package",
    tagline: "أقصى عناية… لأنك تستحقينها",
    description:
      "باكدج الملكة، أكبر مجموعة عناية من مِيرَاد، تجمع المنتجات الأساسية والرفاهية في تجربة واحدة. يشمل شحناً مجانياً، وكارت خصم 10%، وهدية من اختيارك.",
    suitable_for: "من تريد العناية القصوى لشعرها وبشرتها وجسمها في باكدج واحد.",
    ingredients: [],
    benefits: [
      "أكبر مجموعة عناية من مِيرَاد",
      "شحن مجاني",
      "خصم 10% على الطلب القادم",
      "هدية من اختيارك",
    ],
    features: ["شحن مجاني", "كارت خصم 10%", "هدية من اختيارك", "كروت استخدام ومتابعة"],
    usage: [
      "وزّعي روتين الشعر على أسبوعين بالتناوب بين السدر والمشاط.",
      "استخدمي الحناء كل 3–4 أسابيع.",
      "دلّكي زيت وهيبة قبل كل غسل.",
      "استخدمي جواشا للوجه بانتظام.",
      "خصّصي جلسة صقلة أسبوعياً للجسم.",
    ],
    variants: [
      { id: "queen-bundle", label: "الباكدج كامل", price: 1665, compare_at_price: null, stock_quantity: 8, sku: "MIRAD-PKG-QUEEN" },
    ],
    image_url: "/images/mirad/logo-mirad.jpg",
    availability: "available",
    is_featured: true,
    free_shipping: true,
    package_contents: [
      "سدر 300 جم",
      "حناء 300 جم",
      "مشاط بني 300 جم",
      "زيت وهيبة 30 مل",
      "جواشا للوجه",
      "الصقلة المصرية 80 جم",
      "كارت الاستخدام",
      "كارت المتابعة والنصائح",
      "كارت خصم 10% على الطلب القادم",
      "هدية من اختيارك",
    ],
    usage_card: [
      "الشعر: سدر ومشاط بالتناوب أسبوعياً.",
      "الحناء: كل 3–4 أسابيع.",
      "الوجه: جواشا بانتظام.",
      "الجسم: صقلة أسبوعياً.",
    ],
    follow_up_card: [
      "استخدمي كارت الخصم في طلبك القادم.",
      "تابعي النتيجة شهرياً.",
      "احفظي الهدية للاستخدام حسب تعليماتها.",
    ],
    discount_card: "خصم 10% على الطلب القادم — الكود داخل الباكدج.",
    gift: "هدية من اختيارك داخل الباكدج.",
  },
]

export const miradProducts = miradItems.filter((item) => item.type === "product")
export const miradPackages = miradItems.filter((item) => item.type === "package")

export const miradReviews: MiradReview[] = [
  { id: 1, itemId: 1, name: "سارة", rating: 5, comment: "السدر غيّر شعري تماماً، أصبح أنعم وأقل تساقطاً من أول شهر.", date: "2026-11-28", isFeatured: true },
  { id: 2, itemId: 3, name: "منى", rating: 5, comment: "المشاط البني رائحته جميلة ونتيجته واضحة على تنعيم الشعر.", date: "2026-11-22", isFeatured: true },
  { id: 3, itemId: 12, name: "هبة", rating: 5, comment: "باكدج الفخامة يستاهل كل جنيه، التغليف راقي والهدية لمسة جميلة.", date: "2026-11-19", isFeatured: true },
  { id: 4, itemId: 2, name: "نور", rating: 4, comment: "الحناء لونها طبيعي وثابت، وتركت شعري ناعماً. أنصح بتجربتها.", date: "2026-11-15", isFeatured: false },
  { id: 5, itemId: 6, name: "ريم", rating: 5, comment: "زيت وهيبة خفيف ومش تقيل، وريحة الشعر بتفضل حلوة.", date: "2026-11-11", isFeatured: false },
  { id: 6, itemId: 5, name: "ياسمين", rating: 4, comment: "تاج الأعشاب استخدمته كمنقوع زيتي، فروة رأسي ارتاحت جداً.", date: "2026-11-06", isFeatured: false },
  { id: 7, itemId: 9, name: "أمل", rating: 5, comment: "الصقلة المصرية ريحتها تحفة وبشرة جسمي بقت ناعمة جداً.", date: "2026-11-02", isFeatured: true },
  { id: 8, itemId: 10, name: "دينا", rating: 5, comment: "باكدج نينو مثالي للبداية، الكروت سهّلت عليّ الالتزام بالروتين.", date: "2026-10-29", isFeatured: false },
  { id: 9, itemId: 7, name: "سلمى", rating: 4, comment: "الجذور كغسول عشبي خفيف على الفروة ونتيجته مرضية.", date: "2026-10-24", isFeatured: false },
  { id: 10, itemId: 13, name: "مي", rating: 5, comment: "باكدج الملكة هدية لنفسي، كل حاجة فيه ممتازة والشحن كان سريع.", date: "2026-10-18", isFeatured: false },
]

export function getMiradItem(idOrSlug: number | string): MiradItem | undefined {
  if (typeof idOrSlug === "number") {
    return miradItems.find((item) => item.id === idOrSlug)
  }
  return miradItems.find((item) => item.slug === idOrSlug)
}

export function getReviewsForItem(itemId: number): MiradReview[] {
  return miradReviews
    .filter((review) => review.itemId === itemId)
    .sort((a, b) => b.date.localeCompare(a.date))
}

export const featuredReviews = miradReviews.filter((review) => review.isFeatured)

export function getAverageRating(reviews: MiradReview[]): number {
  if (reviews.length === 0) return 0
  return reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
}

/** السعر الافتراضي = أول وزن/حجم متاح */
export function getDefaultVariant(item: MiradItem): MiradVariant {
  return item.variants[0]
}

export function formatEGP(value: number): string {
  return `${new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 0 }).format(value)} ج`
}

export function getDiscountPercent(
  price: number,
  compareAt: number | null | undefined,
): number | null {
  if (!compareAt || compareAt <= price) return null
  return Math.round(((compareAt - price) / compareAt) * 100)
}

export function getItemStock(item: MiradItem): number {
  return item.variants.reduce((sum, variant) => sum + variant.stock_quantity, 0)
}

export function isItemAvailable(item: MiradItem): boolean {
  return item.availability === "available" && getItemStock(item) > 0
}

/** كل صور المنتج (حتى 10) مع التوافق مع العناصر القديمة ذات الصورة الواحدة. */
export function getItemImages(item: MiradItem): string[] {
  const list = Array.isArray(item.image_urls)
    ? item.image_urls.filter((url): url is string => typeof url === "string" && Boolean(url.trim()))
    : []
  if (list.length > 0) return list.slice(0, 10)
  return item.image_url ? [item.image_url] : []
}
