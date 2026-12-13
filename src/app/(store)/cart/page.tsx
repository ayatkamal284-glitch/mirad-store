import { CartView } from "@/components/cart/CartView"

export const metadata = {
  title: "سلة المشتريات",
  description:
    "سلة مشتريات مِيرَاد — راجعي المنتجات والباكدجات، عدّلي الكميات، واختاري المحافظة لحساب الشحن تلقائياً.",
}

export default function CartPage() {
  return (
    <main className="arabic pb-16">
      <section className="bg-primary-950 py-12 text-white">
        <div className="mx-auto max-w-7xl px-4">
          <p className="text-sm font-bold text-accent-300">خطوة بخطوة</p>
          <h1 className="mt-2 text-4xl font-bold">سلة المشتريات</h1>
          <p className="mt-3 max-w-2xl leading-8 text-primary-100">
            راجعي اختياراتك، عدّلي الكميات، واختاري محافظة الشحن ليُحدَّث الإجمالي تلقائياً
            مع أي كوبون أو شحن مجاني.
          </p>
        </div>
      </section>

      <CartView />
    </main>
  )
}
