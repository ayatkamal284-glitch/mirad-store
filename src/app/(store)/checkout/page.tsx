import CheckoutView from "@/components/checkout/checkout"

export const metadata = {
  title: "إتمام الطلب",
  description:
    "أكملي طلبك من مِيرَاد: بيانات الشحن، محافظة الشحن، الكوبون، وطريقة الدفع مع رفع إيصال المحفظة عند الحاجة.",
}

export default function CheckoutPage() {
  return (
    <main className="arabic pb-16">
      <section className="bg-primary-950 py-12 text-white">
        <div className="mx-auto max-w-7xl px-4">
          <p className="text-sm font-bold text-accent-300">خطوة واحدة أخيرة</p>
          <h1 className="mt-2 text-4xl font-bold">إتمام الطلب</h1>
          <p className="mt-3 max-w-2xl leading-8 text-primary-100">
            يمكنك إتمام الطلب كزائرة دون إنشاء حساب. اختاري المحافظة ليُحسب الشحن تلقائياً،
            ثم طريقة الدفع المناسبة. طلبك يُسجَّل مباشرة في نظام مِيرَاد.
          </p>
        </div>
      </section>

      <CheckoutView />
    </main>
  )
}
