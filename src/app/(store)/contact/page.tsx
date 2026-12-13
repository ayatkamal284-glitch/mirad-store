import Link from "next/link"
import { ContactChannels } from "@/components/storefront/ContactChannels"
import { StoreWhatsAppLink } from "@/components/storefront/StoreWhatsAppLink"
import { EditableText } from "@/components/storefront/EditableText"
import { SectionBanner } from "@/components/storefront/SectionBanner"

export const metadata = {
  title: "تواصل معنا",
  description:
    "تواصلي مع مِيرَاد عبر واتساب أو إنستغرام وفيسبوك للاستفسار عن المنتجات والباكدجات والشحن.",
}

const CHANNELS_NOTE = [
  "اذكري اسم المنتج أو الباكدج والوزن المطلوب لتسريع الرد.",
  "لمتابعة طلب، أرسلي رقم الطلب أو رقم الهاتف المستخدم في الشراء.",
  "لأي مشكلة في منتج وصل، أرفقي صورة واضحة مع وصف المشكلة.",
  "نرد عادة خلال ساعات العمل، وقد يتأخر الرد قليلاً في المواسم المزدحمة.",
]

export default function ContactPage() {
  return (
    <main className="arabic pb-16">
      <section className="bg-primary-950 py-16 text-white">
        <div className="mx-auto max-w-7xl px-4">
          <p className="text-sm font-bold text-accent-300">نحن هنا لمساعدتك</p>
          <EditableText
            page="contact"
            field="heading"
            as="h1"
            className="mt-3 text-4xl font-bold sm:text-5xl"
            fallback="تواصلي مع مِيرَاد"
          />
          <EditableText
            page="contact"
            field="intro"
            as="p"
            className="mt-4 max-w-2xl leading-8 text-primary-100"
            fallback="سواء كان لديك سؤال عن منتج، أو تحتاجين مساعدة في اختيار باكدج، أو متابعة طلب — اختاري القناة الأنسب لك وسنكون سعداء بالرد."
            preserveLines
          />
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-6 empty:hidden">
        <SectionBanner slot="contact" />
      </div>

      <div className="mx-auto max-w-7xl px-4">
        <div className="pt-14">
          <ContactChannels />
        </div>

        <section className="mt-10 grid gap-6 lg:grid-cols-3">
          <div className="rounded-brand border border-accent-300 bg-accent-50 p-6 lg:col-span-2">
            <h2 className="text-xl font-bold text-primary-950">قبل أن تراسلينا</h2>
            <ul className="mt-3 space-y-2 text-sm leading-7 text-gray-700">
              {CHANNELS_NOTE.map((line) => (
                <li key={line}>— {line}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-brand border border-black/5 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-primary-950">ساعات الرد</h2>
            <p className="mt-2 text-sm leading-7 text-gray-600">
              السبت — الخميس
              <br />
              <span className="numeric" dir="ltr">10:00 — 20:00</span>
              <br />
              الجمعة: حسب توفر الفريق
            </p>
            <p className="mt-4 text-sm leading-7 text-gray-600">
              رسائل واتساب تُستقبل على مدار اليوم، ويتم الرد عليها خلال ساعات العمل.
            </p>
          </div>
        </section>

        <section className="mt-10 rounded-brand bg-primary-900 p-8 text-center text-white sm:p-10">
          <h2 className="text-2xl font-bold">أسئلة الشحن والاستبدال؟</h2>
          <p className="mx-auto mt-3 max-w-2xl leading-8 text-primary-100">
            جمعنا لك كل التفاصيل عن الشحن داخل مصر، سياسة الاستبدال، والأسئلة
            الشائعة في صفحة واحدة واضحة.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/policies/"
              className="rounded-brand bg-accent-500 px-6 py-3 text-sm font-bold text-primary-950 transition-colors hover:bg-accent-400"
            >
              الشحن والسياسات
            </Link>
            <StoreWhatsAppLink className="rounded-brand border border-primary-300/50 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-primary-800">
              اسألي على واتساب
            </StoreWhatsAppLink>
          </div>
        </section>
      </div>
    </main>
  )
}
