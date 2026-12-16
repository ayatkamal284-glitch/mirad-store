import Link from "next/link"
import { PolicyCustomNote } from "@/components/storefront/PolicyCustomNote"
import { StoreWhatsAppLink } from "@/components/storefront/StoreWhatsAppLink"
import { BrandName } from "@/components/storefront/BrandName"
import { EditableText } from "@/components/storefront/EditableText"
import { SectionBanner } from "@/components/storefront/SectionBanner"

export const metadata = {
  title: "الشحن والسياسات والأسئلة الشائعة",
  description:
    "سياسة الشحن داخل مصر، الاستبدال والإرجاع، والأسئلة الشائعة حول منتجات وباكدجات مِيرَاد.",
}

const FAQ = [
  {
    q: "كيف أختار الوزن أو الحجم المناسب؟",
    a: "كل صفحة منتج تعرض الأوزان/الأحجام المتاحة وسعر كل منها. إذا كانت هذه أول تجربة لك، ابدئي بالوزن الأصغر لتجربة المنتج، ثم انتقلي للوزن الأكبر عند التأكد من ملاءمته.",
  },
  {
    q: "كم يستغرق وصول الطلب؟",
    a: "يختلف الوقت حسب المحافظة وشركة الشحن. في المتوسط تستغرق الطلبات داخل مصر من 2 إلى 5 أيام عمل بعد تأكيد الطلب، وقد يزيد الوقت في المواسم المزدحمة أو المناطق البعيدة.",
  },
  {
    q: "هل يوجد شحن دولي؟",
    a: "حالياً نشحن داخل مصر فقط. إذا كنت خارج مصر وتريدين الاستفسار عن إمكانية الشحن، راسلينا على واتساب وسنوضح الخيارات المتاحة إن وُجدت.",
  },
  {
    q: "كيف أعرف أن المنتج أصلي؟",
    a: "جميع منتجاتنا يتم تجهيزها واختيار مكوّناتها بعناية، وتصلك في تغليف المتجر مع بيانات المنتج. إذا كان لديك أي شك في عبوة وصلتك، راسلينا فوراً مع صورة لها.",
  },
  {
    q: "هل المنتجات مناسبة للحوامل أو الأطفال؟",
    a: "بعض الأعشاب والزيوت قد لا تكون مناسبة لجميع الحالات. ننصح باستشارة الطبيب قبل الاستخدام إذا كنت حاملاً أو مرضعة أو لديك حساسية معروفة، وقومي دائماً باختبار حساسية بسيط على منطقة صغيرة من الجلد.",
  },
  {
    q: "ماذا أفعل إذا ظهرت حساسية؟",
    a: "توقفي عن الاستخدام فوراً واغسلي المنطقة بالماء الفاتر. إذا استمرت الأعراض، تواصلي مع طبيب. لا نقدّم استشارات طبية، ومعلومات الاستخدام على الموقع لأغراض العناية العامة فقط.",
  },
  {
    q: "هل يمكنني تغيير أو إلغاء الطلب؟",
    a: "يمكن تعديل أو إلغاء الطلب قبل شحنه. راسلينا على واتساب بأسرع وقت مع رقم الطلب. بعد الشحن تصبح التعديلات مرتبطة بسياسة الاستبدال.",
  },
  {
    q: "هل توجد عروض أو كوبونات؟",
    a: "نعم، بعض الباكدجات تشمل كارت خصم 10% على الطلب القادم، وباكدج الفخامة والملكة يشملان شحناً مجانياً وهدية من اختيارك. تابعي إنستغرام وفيسبوك للعروض الموسمية.",
  },
]

export default function PoliciesPage() {
  return (
    <main className="arabic pb-16">
      <section className="bg-primary-950 py-16 text-white">
        <div className="mx-auto max-w-7xl px-4">
          <p className="text-sm font-bold text-accent-300">كل شيء واضح</p>
          <EditableText
            page="policies"
            field="heading"
            as="h1"
            className="mt-3 text-4xl font-bold sm:text-5xl"
            fallback="الشحن والسياسات"
          />
          <EditableText
            page="policies"
            field="intro"
            as="p"
            className="mt-4 max-w-2xl leading-8 text-primary-100"
            fallback="هنا تجدين تفاصيل الشحن داخل مصر، سياسة الاستبدال والإرجاع، وإجابات الأسئلة الشائعة — حتى تعرفي بالضبط ماذا تتوقعين قبل الطلب."
            preserveLines
          />
          <nav className="mt-6 flex flex-wrap gap-2 text-sm" aria-label="أقسام السياسات">
            <a href="#shipping" className="rounded-full bg-primary-900 px-4 py-1.5 font-bold text-primary-100 hover:text-white">الشحن</a>
            <a href="#returns" className="rounded-full bg-primary-900 px-4 py-1.5 font-bold text-primary-100 hover:text-white">الاستبدال والإرجاع</a>
            <a href="#faq" className="rounded-full bg-primary-900 px-4 py-1.5 font-bold text-primary-100 hover:text-white">الأسئلة الشائعة</a>
          </nav>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 pt-6 empty:hidden">
        <SectionBanner slot="policies" />
      </div>

      <div className="mx-auto max-w-4xl px-4">
        {/* الشحن */}
        <section id="shipping" className="scroll-mt-32 pt-14">
          <h2 className="text-3xl font-bold text-primary-950">سياسة الشحن</h2>
          <div className="mt-4 space-y-3 leading-8 text-gray-700">
            <p>
              نشحن حالياً إلى جميع محافظات مصر. تُحسب تكلفة الشحن حسب المحافظة
              ويظهر المبلغ النهائي قبل تأكيد الطلب.
            </p>
            <p>
              <strong className="text-primary-900">شحن مجاني:</strong> باكدج الفخامة
              وباكدج الملكة يشملان شحناً مجانياً لأي مكان في مصر. باكدج نينو يُضاف
              إليه الشحن، وباكدج الدلال يُحسب له الشحن وفق المحافظة.
            </p>
            <p>
              <strong className="text-primary-900">مدة التوصيل:</strong> من 2 إلى 5
              أيام عمل في المتوسط بعد تأكيد الطلب، وقد تختلف حسب شركة الشحن
              والمحافظة والمواسم.
            </p>
            <p>
              <strong className="text-primary-900">تتبع الطلب:</strong> بمجرد شحن
              الطلب نشاركك بيانات الشحن عبر واتساب أو الهاتف المسجل.
            </p>
          </div>
          <PolicyCustomNote field="policyShipping" />
        </section>

        {/* الاستبدال */}
        <section id="returns" className="mt-12 scroll-mt-32">
          <h2 className="text-3xl font-bold text-primary-950">الاستبدال والإرجاع</h2>
          <div className="mt-4 space-y-3 leading-8 text-gray-700">
            <p>
              رضاك يهمنا. إذا وصلك منتج مختلف عن طلبك أو وصل تالفاً، راسلينا على
              واتساب خلال 48 ساعة من الاستلام مع صورة للمنتج والتغليف، وسنعمل على
              استبداله أو تعويضه.
            </p>
            <p>
              <strong className="text-primary-900">المنتجات الطبيعية:</strong> لأسباب
              صحية، لا يمكن إرجاع أو استبدال العبوات المفتوحة أو المستخدمة. يمكن
              الاستبدال إذا كانت العبوة مغلقة بحالتها الأصلية وغير مستخدمة.
            </p>
            <p>
              <strong className="text-primary-900">الباكدجات:</strong> إذا كان
              الباكدج مغلقاً بالكامل وغير مستخدم، يمكن مناقشة الاستبدال خلال 14
              يوماً من الاستلام وفق حالة المنتجات.
            </p>
            <p>
              <strong className="text-primary-900">تكلفة الإرجاع:</strong> في حالات
              الخطأ من جهتنا أو المنتج التالف نتحمل تكلفة الشحن. في حالات أخرى
              تُحدد التكلفة حسب الحالة والمحافظة.
            </p>
            <p>
              <strong className="text-primary-900">الاستثناءات:</strong> المنتجات
              المجانية أو الهدايا داخل الباكدجات غير قابلة للإرجاع منفردة، وكذلك
              المنتجات التي تم فتحها أو استخدامها.
            </p>
          </div>
          <PolicyCustomNote field="policyReturn" />
        </section>

        {/* الأسئلة الشائعة */}
        <section id="faq" className="mt-12 scroll-mt-32">
          <h2 className="text-3xl font-bold text-primary-950">الأسئلة الشائعة</h2>
          <PolicyCustomNote field="policyFaq" />
          <div className="mt-4 space-y-3">
            {FAQ.map((item) => (
              <details key={item.q} className="group rounded-brand border border-black/5 bg-white p-4 shadow-sm">
                <summary className="cursor-pointer list-none text-base font-bold text-primary-900 marker:hidden">
                  <span className="flex items-center justify-between gap-3">
                    {item.q}
                    <span className="text-primary-500 transition-transform group-open:rotate-45" aria-hidden="true">＋</span>
                  </span>
                </summary>
                <p className="mt-3 border-t border-black/5 pt-3 text-sm leading-7 text-gray-600">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* تنبيه */}
        <section className="mt-10 rounded-brand border border-accent-300 bg-accent-50 p-6">
          <h2 className="text-lg font-bold text-primary-950">ملاحظة مهمة</h2>
          <p className="mt-2 text-sm leading-7 text-gray-700">
            المعلومات والنصائح على الموقع لأغراض العناية العامة، وليست بديلاً عن
            استشارة طبية. النتائج تختلف من شخص لآخر حسب نوع الشعر أو البشرة
            والالتزام بالروتين. ننصح دائماً باختبار حساسية بسيط قبل الاستخدام
            الكامل.
          </p>
        </section>

        <section className="mt-10 rounded-brand bg-primary-900 p-8 text-center text-white">
          <h2 className="text-2xl font-bold">لم تجدي إجابة سؤالك؟</h2>
          <p className="mt-2 text-primary-100">راسلينا على واتساب وسنساعدك مباشرة.</p>
          <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
            <StoreWhatsAppLink className="rounded-brand bg-accent-500 px-6 py-3 text-sm font-bold text-primary-950 transition-colors hover:bg-accent-400">
              واتساب <BrandName />
            </StoreWhatsAppLink>
            <Link
              href="/contact/"
              className="rounded-brand border border-primary-300/50 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-primary-800"
            >
              صفحة التواصل
            </Link>
          </div>
        </section>
      </div>
    </main>
  )
}
