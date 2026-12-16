import Link from "next/link"
import { EditableText } from "@/components/storefront/EditableText"
import { SectionBanner } from "@/components/storefront/SectionBanner"
import { BrandName } from "@/components/storefront/BrandName"
import { FeatherIcon, HeartIcon, LeafIcon } from "@/components/ui/Icons"

export const metadata = {
  title: "حكاية مِيرَاد",
  description:
    "حكاية مِيرَاد: اسم يعني العطاء والضيافة، ورحلة بدأت من الإيمان بأن الجمال الحقيقي يأتي من مكوّنات طبيعية صادقة.",
}

const VALUES = [
  {
    title: "الصدق في المكوّن",
    body: "نختار أعشاباً وحناً وزيوتاً مفهومة المصدر، ونكتب المكوّنات وطريقة الاستخدام بوضوح دون مبالغة.",
    icon: <LeafIcon className="h-7 w-7 text-primary-700" />,
  },
  {
    title: "البساطة في الروتين",
    body: "نؤمن أن العناية لا تحتاج عشرات المنتجات، بل خطوات قليلة منتظمة تعرفينها وتستطيعين الالتزام بها.",
    icon: <FeatherIcon className="h-7 w-7 text-primary-700" />,
  },
  {
    title: "الاحترام في التفاصيل",
    body: "من التغليف إلى كروت المتابعة وردود واتساب، نتعامل مع كل طلب كأنه هدية نُعدّها بعناية.",
    icon: <HeartIcon className="h-7 w-7 text-primary-700" />,
  },
]

const SECTIONS = [
  {
    title: "العناية بالشعر",
    body: "سدر، حناء، مشاط، تاج أعشاب، زيت وهيبة وجذور — أساسيات طبيعية للغسيل والتغذية والتنعيم.",
    href: "/products/#hair",
  },
  {
    title: "العناية بالبشرة",
    body: "أدوات وروتين لطيف، مثل جواشا للوجه، لدعم إشراقة البشرة وتخفيف الانتفاخ.",
    href: "/products/#skin",
  },
  {
    title: "العناية بالجسم",
    body: "الصقلة المصرية بمكوناتها العشبية، لتقشير طبيعي ونعومة برائحة منعشة.",
    href: "/products/#body",
  },
  {
    title: "الباكدجات",
    body: "أربع مجموعات جاهزة: نينو، الدلال، الفخامة، والملكة — مع كروت استخدام ومتابعة.",
    href: "/packages/",
  },
]

export default function AboutPage() {
  return (
    <main className="arabic pb-16">
      {/* الواجهة */}
      <section data-section="story-hero" className="bg-primary-950 py-16 text-white">
        <div className="mx-auto max-w-7xl px-4">
          <p className="text-sm font-bold text-accent-300">حكاية <BrandName /></p>
          <EditableText
            page="about"
            field="heroTitle"
            as="h1"
            className="mt-3 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl"
            fallback="من اسم يعني العطاء… إلى عناية تشبهك"
          />
          <EditableText
            page="about"
            field="heroDescription"
            as="p"
            className="mt-5 max-w-2xl leading-8 text-primary-100 sm:text-lg"
            fallback="«مِيرَاد» اسم يحمل معنى العطاء والضيافة. اخترناه لأننا نريد أن تكون كل عبوة تصل إليك عطاءً من الطبيعة، وضيافة في التفاصيل، وروتيناً بسيطاً يمنحك إحساساً حقيقياً بالعناية."
            preserveLines
          />
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 pt-6 empty:hidden">
        <SectionBanner slot="about" />
      </div>

      <div className="mx-auto max-w-4xl px-4">
        {/* البداية */}
        <section data-section="story" className="pt-14">
          <EditableText
            page="about"
            field="storyTitle"
            as="h2"
            className="text-3xl font-bold text-primary-950"
            fallback="كيف بدأت الحكاية؟"
          />
          <div className="mt-5 space-y-5 text-base leading-8 text-gray-700 sm:text-lg">
            <EditableText
              page="about"
              field="storyIntro"
              as="p"
              fallback="بدأت مِيرَاد من ملاحظة بسيطة: كثير من النساء يبحثن عن عناية طبيعية، لكنهن يجدن إما منتجات غامضة المكوّنات، أو وصفات متفرقة بلا طريقة استخدام واضحة. كان السؤال: لماذا لا تكون هناك علامة تجمع الاثنين — مكوّنات طبيعية صادقة، وروتين مفهوم يمكن الالتزام به؟"
              preserveLines
            />
            <p>
              من هنا بدأنا نجمع أساسيات العناية الطبيعية التي تستخدمها المرأة
              المصرية منذ سنوات: السدر لغسيل الشعر، الحناء للون والتغذية، المشاط
              للتنعيم، الأعشاب للفروة، والزيوت للتغذية. ثم أضفنا إليها تفاصيل
              تجعل التجربة أسهل: أوزاناً مختلفة، كروت استخدام، وباكدجات مرتبة
              حسب الاحتياج.
            </p>
            <p>
              لم تكن البداية كبيرة. كانت عبوات صغيرة، وتجارب من الأهل والصديقات،
              وملاحظات تُكتب وتُعدّل حتى وصلنا إلى تشكيلة نفتخر بأن نقدّمها باسم
              <BrandName />.
            </p>
          </div>
        </section>

        {/* المعنى */}
        <section data-section="story-accent" className="brand-mirad-only mt-12 rounded-brand border border-accent-300 bg-accent-50 p-8">
          <h2 className="text-2xl font-bold text-primary-950">لماذا اسم «مِيرَاد»؟</h2>
          <p className="mt-4 leading-8 text-gray-700">
            كلمة «مِيرَاد» مرتبطة بالعطاء والضيافة. اخترناها لأننا نرى العناية
            بالجمال شكلاً من أشكال الضيافة: أن تُضيافي نفسك، وتُعطي شعرك وبشرتك
            وجسمك ما يستحقان. وفي كل باكدج أو عبوة من مِيرَاد نضع هذه الفكرة
            أمامنا: أن يشعر من تستخدمها أنها استقبلت هدية، لا مجرد منتج.
          </p>
        </section>

        {/* الفلسفة */}
        <section data-section="story-values" className="mt-12">
          <EditableText
            page="about"
            field="philosophyTitle"
            as="h2"
            className="text-3xl font-bold text-primary-950"
            fallback="فلسفتنا في العناية"
          />
          <EditableText
            page="about"
            field="philosophyBody"
            as="p"
            className="mt-3 leading-8 text-gray-700"
            fallback="لا نعدك بمعجزة، بل بروتين طبيعي واضح. النتائج تختلف من شخص لآخر، لكن ما نضمنه هو الصدق في المكوّن، والوضوح في الخطوات، والاحترام في التعامل."
            preserveLines
          />
          <div className="mt-6 grid gap-5 sm:grid-cols-3">
            {VALUES.map((value) => (
              <article key={value.title} className="rounded-brand border border-black/5 bg-white p-6 shadow-sm">
                <span className="text-primary-700" aria-hidden="true">{value.icon}</span>
                <h3 className="mt-3 text-lg font-bold text-primary-950">{value.title}</h3>
                <p className="mt-2 text-sm leading-7 text-gray-600">{value.body}</p>
              </article>
            ))}
          </div>
        </section>

        {/* ماذا نقدم */}
        <section data-section="story-offer" className="mt-12">
          <h2 className="text-3xl font-bold text-primary-950">ماذا تجدين في <BrandName />؟</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {SECTIONS.map((section) => (
              <Link
                key={section.title}
                href={section.href}
                className="group rounded-brand border border-black/5 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
              >
                <h3 className="text-lg font-bold text-primary-900 group-hover:text-primary-600">{section.title}</h3>
                <p className="mt-2 text-sm leading-7 text-gray-600">{section.body}</p>
                <span className="mt-3 inline-block text-sm font-bold text-primary-600">تصفّحي القسم ←</span>
              </Link>
            ))}
          </div>
        </section>

        {/* الوعد */}
        <section data-section="story-promise" className="mt-12 rounded-brand bg-primary-900 p-8 text-white sm:p-10">
          <h2 className="text-2xl font-bold">وعد <BrandName /></h2>
          <ul className="mt-4 space-y-3 leading-8 text-primary-100">
            <li>— أن نكتب المكوّنات وطريقة الاستخدام بوضوح، دون وعود مبالغ فيها.</li>
            <li>— أن نختار مكوّنات طبيعية ونحافظ على جودتها من الدفعة للدفعة.</li>
            <li>— أن نجيب على أسئلتك عبر واتساب قبل الشراء وبعده.</li>
            <li>— أن نتعامل مع أي مشكلة في الطلب بجدية واحترام.</li>
          </ul>
        </section>

        {/* دعوة */}
        <section data-section="story-cta" className="mt-12 text-center">
          <h2 className="text-3xl font-bold text-primary-950">جاهزة تبدأين روتينك؟</h2>
          <p className="mx-auto mt-3 max-w-2xl leading-8 text-gray-700">
            ابدئي بمنتج واحد أو باكدج كامل — المهم أن تكون البداية بسيطة ومستمرة.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/products/"
              className="rounded-brand bg-primary-800 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-primary-700"
            >
              تصفّحي المنتجات
            </Link>
            <Link
              href="/packages/"
              className="rounded-brand border border-primary-700 px-6 py-3 text-sm font-bold text-primary-800 transition-colors hover:bg-primary-50"
            >
              اكتشفي الباكدجات
            </Link>
          </div>
        </section>
      </div>
    </main>
  )
}
