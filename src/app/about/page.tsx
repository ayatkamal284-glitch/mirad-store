export default function AboutPage() {
  return (
    <main className="arabic min-h-screen flex items-center justify-center px-4 pb-12">
      <div className="max-w-2xl mx-auto w-full text-center">
        <h1 className="text-3xl font-bold mb-6 arabic">
          حكاية مِيرَاد
        </h1>

        <p className="text-lg text-gray-600 arabic line-clamp-8">
          مِيرَاد، اسم يعني 'المعطاء' و 'الضيافة'. نؤمن في متجر مِيرَاد بأن الجمال
          الحقيقي يأتي من المكونات الطبيعية والعناية الذاتية الواعية. تم إنشاؤنا
          لتقديم أجود أنواع الحنا والباكدجات والمنتجات الطبيعية التي
          تحترم طبيعة بشرتك و شعرك.
        </p>

        <p className="text-lg text-gray-600 arabic mt-6 line-clamp-8">
          بدأت الرحلة عندما لاحظنا نقص الخيارات الطبيعية والآمنة في السوق،
          فقررنا أن نكون الوجهة الموثوقة لكل من seeks authentic soins de beauté.
          جميع منتجاتنا يتم اختيارها بعناية وتم اختبارها لضمان
          الجودة والفعالية.
        </p>

        <div className="mt-8">
          <h2 className="text-xl font-bold mb-4 arabic">
            قيمنا
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="arabic">
              <p className="font-bold">مكونات طبيعية</p>
              <p className="text-gray-600 line-clamp-2">
                نستخدم فقطingredients الطبيعية والنباتية.
              </p>
            </div>
            <div className="arabic">
              <p className="font-bold">جودة عالية</p>
              <p className="text-gray-600 line-clamp-2">
                منتجاتنا تخضع لرقابة جودة صارمة.
              </p>
            </div>
            <div className="arabic">
              <p className="font-bold">خدمة عملاء مميزة</p>
              <p className="text-gray-600 line-clamp-2">
                نحن هنا لمساعدتك في كل خطوة.
              </p>
            </div>
            <div className="arabic">
              <p className="font-bold">شحن مجاني</p>
              <p className="text-gray-600 line-clamp-2">
                على باكدجات الفخامة والملكة.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}