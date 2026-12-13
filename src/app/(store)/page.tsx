import Link from "next/link"
import { Featured } from "@/components/storefront/Featured"
import { Testimonials } from "@/components/storefront/Testimonials"
import { EditableText } from "@/components/storefront/EditableText"
import { SectionBanner } from "@/components/storefront/SectionBanner"
import { miradItems, miradPackages, miradProducts } from "@/lib/catalog/mirad"

export const metadata = {
  title: "عناية طبيعية من قلب الطبيعة",
  description:
    "متجر مِيرَاد: سدر، حناء، مشاط، تاج أعشاب، زيوت وباكدجات عناية طبيعية للشعر والبشرة والجسم، بأسلوب عربي أصيل.",
}

const VALUE_CARDS = [
  {
    title: "مكوّنات طبيعية",
    body: "أعشاب وحنا وزيوت مختارة بعناية، بدون إضافات كيميائية قاسية.",
    icon: "🌿",
  },
  {
    title: "روتين واضح",
    body: "كروت استخدام ومتابعة مع الباكدجات لتعرفي خطوة بخطوة ماذا تفعلين.",
    icon: "📋",
  },
  {
    title: "عناية تشبهك",
    body: "منتجات للشعر والبشرة والجسم، ولكل مرحلة من رحلة عنايتك.",
    icon: "✨",
  },
]

export default function HomePage() {
  const featuredProducts = miradProducts.filter((item) => item.is_featured)

  return (
    <main className="arabic">
      {/* الواجهة الرئيسية */}
      <section className="relative overflow-hidden bg-primary-950 text-white">
        <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-primary-700/40 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-32 -right-16 h-80 w-80 rounded-full bg-accent-500/20 blur-3xl" aria-hidden="true" />

        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:py-20 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-accent-400/40 bg-primary-900/60 px-4 py-1.5 text-xs font-bold text-accent-300">
              <span aria-hidden="true">🌿</span>
              <EditableText
                page="home"
                field="heroEyebrow"
                fallback="عناية طبيعية 100% — صنع بحب في مصر"
              />
            </p>
            <h1 className="mt-5 text-4xl font-bold leading-tight sm:text-5xl">
              <EditableText page="home" field="heroTitle" fallback="استمدي جمالك" />
              <EditableText
                page="home"
                field="heroHighlight"
                as="span"
                className="mt-2 block text-accent-300"
                fallback="من قلب الطبيعة"
              />
            </h1>
            <EditableText
              page="home"
              field="heroDescription"
              as="p"
              className="mt-5 max-w-xl text-base leading-8 text-primary-100 sm:text-lg"
              fallback="في مِيرَاد نؤمن أن العناية الحقيقية تبدأ من مكوّنات بسيطة وصادقة. سدر، حناء، مشاط، أعشاب وزيوت طبيعية… وباكدجات جاهزة ترافقك خطوة بخطوة في روتين يشبهك."
              preserveLines
            />
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/products/"
                className="rounded-brand bg-accent-500 px-6 py-3 text-center text-sm font-bold text-primary-950 transition-colors hover:bg-accent-400"
              >
                تسوّقي المنتجات
              </Link>
              <Link
                href="/packages/"
                className="rounded-brand border border-primary-300/50 px-6 py-3 text-center text-sm font-bold text-white transition-colors hover:bg-primary-800"
              >
                اكتشفي الباكدجات
              </Link>
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-primary-800 pt-6 text-center">
              <div>
                <dt className="text-xs text-primary-300">عنصر عناية</dt>
                <dd className="mt-1 text-2xl font-bold text-accent-300">{miradItems.length}</dd>
              </div>
              <div>
                <dt className="text-xs text-primary-300">أقسام عناية</dt>
                <dd className="mt-1 text-2xl font-bold text-accent-300">3</dd>
              </div>
              <div>
                <dt className="text-xs text-primary-300">باكدجات جاهزة</dt>
                <dd className="mt-1 text-2xl font-bold text-accent-300">{miradPackages.length}</dd>
              </div>
            </dl>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute inset-0 -rotate-3 rounded-[2rem] border border-accent-400/30" aria-hidden="true" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-primary-900 shadow-2xl">
              <img
                src="/images/mirad/logo-mirad.jpg"
                alt="شعار مِيرَاد"
                className="h-72 w-full object-cover sm:h-96"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-primary-950 via-primary-950/80 to-transparent p-6">
                <p className="text-lg font-bold text-white">مِيرَاد</p>
                <p className="mt-1 text-sm text-primary-200">جمال من قلب الطبيعة — لكل شعر وبشرة وجسم.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto mt-6 max-w-7xl px-4 empty:hidden">
        <SectionBanner slot="home" />
      </div>

      {/* شريط الثقة */}
      <section className="border-b border-black/5 bg-white">
        <div className="mx-auto grid max-w-7xl gap-4 px-4 py-6 text-center text-sm sm:grid-cols-3">
          <p className="font-bold text-primary-800">🚚 شحن لكل محافظات مصر</p>
          <p className="font-bold text-primary-800">🎁 هدايا وكروت خصم داخل باكدجات مختارة</p>
          <p className="font-bold text-primary-800">💬 دعم عبر واتساب قبل وبعد الطلب</p>
        </div>
      </section>

      {/* لماذا مِيرَاد */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <div className="text-center">
          <p className="text-sm font-bold text-primary-600">لماذا مِيرَاد؟</p>
          <h2 className="mt-2 text-3xl font-bold text-primary-950">عناية بسيطة… بجودة تلمسينها</h2>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {VALUE_CARDS.map((card) => (
            <article key={card.title} className="rounded-brand border border-black/5 bg-white p-6 shadow-sm">
              <span className="text-3xl" aria-hidden="true">{card.icon}</span>
              <h3 className="mt-3 text-lg font-bold text-primary-950">{card.title}</h3>
              <p className="mt-2 text-sm leading-7 text-gray-600">{card.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* المنتجات والباكدجات */}
      <section className="bg-white py-14">
        <div className="mx-auto max-w-7xl px-4">
          <Featured products={featuredProducts} packages={miradPackages} />
        </div>
      </section>

      {/* حكاية مِيرَاد */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="grid items-center gap-8 overflow-hidden rounded-brand bg-primary-900 text-white lg:grid-cols-2">
          <div className="p-8 sm:p-10">
            <p className="text-sm font-bold text-accent-300">حكاية مِيرَاد</p>
            <EditableText
              page="home"
              field="storyTitle"
              as="h2"
              className="mt-2 text-3xl font-bold"
              fallback="من اسم يعني العطاء… إلى روتين يليق بك"
            />
            <EditableText
              page="home"
              field="storyBody"
              as="p"
              className="mt-4 leading-8 text-primary-100"
              fallback="بدأت مِيرَاد من فكرة بسيطة: أن تجد كل امرأة عناية طبيعية صادقة، بمكوّنات مفهومة وطريقة استخدام واضحة. اسم «مِيرَاد» يحمل معنى العطاء والضيافة، وهو ما نقدّمه في كل عبوة: عطاء من الطبيعة، وضيافة في التفاصيل."
              preserveLines
            />
            <Link
              href="/about/"
              className="mt-6 inline-flex rounded-brand bg-accent-500 px-6 py-3 text-sm font-bold text-primary-950 transition-colors hover:bg-accent-400"
            >
              اقرئي الحكاية كاملة
            </Link>
          </div>
          <div className="h-full min-h-64 bg-primary-800">
            <img
              src="/images/mirad/sidr.jpg"
              alt="أعشاب طبيعية من مِيرَاد"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* الآراء */}
      <section className="bg-white py-16">
        <Testimonials />
      </section>

      {/* دعوة للتواصل */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="rounded-brand border border-accent-300 bg-accent-50 p-8 text-center sm:p-12">
          <EditableText
            page="home"
            field="contactTitle"
            as="h2"
            className="text-3xl font-bold text-primary-950"
            fallback="محتاجة مساعدة في اختيار الأنسب؟"
          />
          <EditableText
            page="home"
            field="contactBody"
            as="p"
            className="mx-auto mt-3 max-w-2xl leading-8 text-gray-700"
            fallback="فريق مِيرَاد موجود لمساعدتك في اختيار المنتج أو الباكدج المناسب لشعرك وبشرتك. تواصلي معنا على واتساب وسنرد عليك بأسرع وقت."
            preserveLines
          />
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <a
              href="https://wa.me/201107125799"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-brand bg-primary-800 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-primary-700"
            >
              واتساب مِيرَاد
            </a>
            <Link
              href="/contact/"
              className="rounded-brand border border-primary-700 px-6 py-3 text-sm font-bold text-primary-800 transition-colors hover:bg-primary-50"
            >
              كل طرق التواصل
            </Link>
          </div>
        </div>
      </section>
    </main>
  )
}
