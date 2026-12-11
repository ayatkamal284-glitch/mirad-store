import Banner from "@/components/storefront/Banner";
import Featured from "@/components/storefront/Featured";
import Reviews from "@/components/storefront/Reviews";
import { Suspense } from "react";

export default function HomePage() {
  return (
    <main className="arabic">
      <Suspense fallback={<p className="arabic">جاري التحميل...</p>}>
        <section className="pt-8 pb-16">
          <Banner />
        </section>

        <section className="max-w-7xl mx-auto px-4">
          <Featured />
        </section>

        <section className="mt-16 pb-16">
          <Reviews />
        </section>
      </Suspense>
    </main>
  );
}