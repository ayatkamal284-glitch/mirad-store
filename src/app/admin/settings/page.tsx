"use client"

/**
 * الإعدادات العامة — تُحفظ فعلياً وتنعكس في المتجر:
 * - الشحن: سعر كل محافظة + حد الشحن المجاني.
 * - الدفع: تفعيل/تعطيل الطرق وبيانات التحويل.
 * - بيانات المتجر: واتساب والسوشيال ميديا.
 * - السياسات: نصوص الشحن والاستبدال والأسئلة الشائعة.
 *
 * الوصول محصور بالمديرة العامة عبر حارس المسارات في `admin/layout.tsx`.
 */

import { useEffect, useMemo, useState } from "react"
import {
  DEFAULT_SHIPPING_SETTINGS,
  EGYPT_PROVINCES,
  EGYPT_SHIPPING_RATES,
  getEffectiveProvinceRates,
  readShippingSettings,
  saveShippingSettings,
  SHIPPING_SETTINGS_UPDATED_EVENT,
  type EgyptProvince,
} from "@/lib/shipping/egypt"
import {
  DEFAULT_PAYMENT_SETTINGS,
  PAYMENT_SETTINGS_UPDATED_EVENT,
  readPaymentSettings,
  savePaymentSettings,
  type PaymentSettings,
} from "@/lib/checkout/payment-config"
import {
  DEFAULT_STORE_CONTENT,
  readStoreContent,
  saveStoreContent,
  STORE_CONTENT_UPDATED_EVENT,
  type StoreContentSettings,
} from "@/lib/store/settings"
import { useActiveBrand } from "@/lib/brand/use-brand"

type RateMap = Record<EgyptProvince, number>

type SectionStatus = {
  state: "idle" | "saving" | "saved" | "error"
  text?: string
}

function StatusLine({ status }: { status?: SectionStatus }) {
  if (!status || status.state === "idle") return null
  const tone =
    status.state === "saved"
      ? "text-green-700"
      : status.state === "error"
        ? "text-red-700"
        : "text-gray-500"
  return (
    <span className={`text-[11px] font-bold ${tone}`} role="status">
      {status.text ??
        (status.state === "saving" ? "جاري الحفظ..." : status.state === "saved" ? "تم الحفظ" : "خطأ")}
    </span>
  )
}

function buildRates(): RateMap {
  return getEffectiveProvinceRates() as RateMap
}

export default function AdminSettingsPage() {
  const [ready, setReady] = useState(false)
  const [threshold, setThreshold] = useState("")
  const [rates, setRates] = useState<RateMap>(() =>
    EGYPT_PROVINCES.reduce(
      (acc, province) => ({ ...acc, [province]: EGYPT_SHIPPING_RATES[province] }),
      {} as RateMap,
    ),
  )
  const [payment, setPayment] = useState<PaymentSettings>(DEFAULT_PAYMENT_SETTINGS)
  const [content, setContent] = useState<StoreContentSettings>(DEFAULT_STORE_CONTENT)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [statuses, setStatuses] = useState<Record<string, SectionStatus>>({})
  const { brand } = useActiveBrand()

  const setStatus = (key: string, status: SectionStatus) =>
    setStatuses((current) => ({ ...current, [key]: status }))

  const runSave = async (
    key: string,
    action: () => Promise<{ ok: boolean; error: string | null }>,
  ) => {
    setStatus(key, { state: "saving", text: "جاري الحفظ..." })
    const result = await action()
    setStatus(
      key,
      result.ok
        ? { state: "saved", text: "تم الحفظ في قاعدة البيانات" }
        : { state: "error", text: result.error ?? "تعذّر الحفظ." },
    )
  }

  useEffect(() => {
    const load = () => {
      const shipping = readShippingSettings()
      setThreshold(
        shipping.freeShippingThreshold === null ? "" : String(shipping.freeShippingThreshold),
      )
      setRates(buildRates())
      setPayment(readPaymentSettings())
      setContent(readStoreContent())
      setReady(true)
    }
    load()
    window.addEventListener(STORE_CONTENT_UPDATED_EVENT, load)
    window.addEventListener(PAYMENT_SETTINGS_UPDATED_EVENT, load)
    window.addEventListener(SHIPPING_SETTINGS_UPDATED_EVENT, load)
    return () => {
      window.removeEventListener(STORE_CONTENT_UPDATED_EVENT, load)
      window.removeEventListener(PAYMENT_SETTINGS_UPDATED_EVENT, load)
      window.removeEventListener(SHIPPING_SETTINGS_UPDATED_EVENT, load)
    }
  }, [brand])

  const customCount = useMemo(
    () =>
      EGYPT_PROVINCES.filter(
        (province) => rates[province] !== EGYPT_SHIPPING_RATES[province],
      ).length,
    [rates],
  )

  const handleResetRates = () => {
    setRates(
      EGYPT_PROVINCES.reduce(
        (acc, province) => ({ ...acc, [province]: EGYPT_SHIPPING_RATES[province] }),
        {} as RateMap,
      ),
    )
    setThreshold("")
    setMessage({ type: "success", text: "أُعيدت أسعار الشحن الافتراضية — اضغطي حفظ لتثبيتها." })
  }

  const handleSaveShipping = () => {
    const invalid = EGYPT_PROVINCES.find(
      (province) => !Number.isFinite(rates[province]) || rates[province] < 0,
    )
    if (invalid) {
      setStatus("shipping", { state: "error", text: `سعر شحن ${invalid} غير صالح.` })
      return
    }
    const thresholdValue = threshold.trim() === "" ? null : Number(threshold)
    if (thresholdValue !== null && (!Number.isFinite(thresholdValue) || thresholdValue <= 0)) {
      setStatus("shipping", {
        state: "error",
        text: "حد الشحن المجاني يجب أن يكون رقماً أكبر من صفر أو فارغاً.",
      })
      return
    }
    const overrides: Record<string, number> = {}
    for (const province of EGYPT_PROVINCES) {
      if (rates[province] !== EGYPT_SHIPPING_RATES[province]) {
        overrides[province] = Math.round(rates[province])
      }
    }
    void runSave("shipping", () =>
      saveShippingSettings({ freeShippingThreshold: thresholdValue, provinceRates: overrides }),
    )
  }

  const handleSavePayment = () => {
    if (!payment.codEnabled && !payment.walletEnabled) {
      setStatus("payment", {
        state: "error",
        text: "يجب تفعيل طريقة دفع واحدة على الأقل.",
      })
      return
    }
    void runSave("payment", () => savePaymentSettings(payment))
  }

  const handleSaveStoreInfo = () => {
    void runSave("store", () =>
      saveStoreContent({
        whatsappNumber: content.whatsappNumber,
        instagramUrl: content.instagramUrl,
        facebookUrl: content.facebookUrl,
      }),
    )
  }

  const handleSavePolicies = () => {
    void runSave("policies", () =>
      saveStoreContent({
        policyShipping: content.policyShipping,
        policyReturn: content.policyReturn,
        policyFaq: content.policyFaq,
      }),
    )
  }

  if (!ready) {
    return (
      <main className="arabic">
        <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-gray-500">
          جارٍ تحميل الإعدادات…
        </div>
      </main>
    )
  }

  return (
    <main className="arabic">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <header className="mb-6">
          <h1 className="text-2xl font-bold text-primary-950">الإعدادات العامة</h1>
          <p className="mt-1 text-sm text-gray-600">
            أسعار الشحن لكل محافظة، طرق الدفع وبيانات التحويل، بيانات التواصل، وسياسات
            الموقع. كل التغييرات تُحفظ فعلياً وتظهر في المتجر.
          </p>
        </header>

        {message ? (
          <div
            className={`mb-5 rounded-brand border px-4 py-3 text-sm ${
              message.type === "success"
                ? "border-green-200 bg-green-50 text-green-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
            role="status"
          >
            {message.text}
          </div>
        ) : null}

        <div className="space-y-6">
          {/* الشحن */}
          <section className="card" aria-labelledby="shipping-title">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 id="shipping-title" className="text-lg font-bold text-primary-950">الشحن</h2>
                <p className="mt-1 text-sm text-gray-600">
                  عدّلي سعر الشحن لكل محافظة وحدّ الشحن المجاني. {customCount > 0 ? `(${customCount} سعر مخصّص)` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetRates}
                className="rounded-brand border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50"
              >
                استعادة الأسعار الافتراضية
              </button>
            </div>

            <label className="mb-4 block text-sm">
              <span className="mb-1 block text-xs font-medium text-gray-600">
                الشحن المجاني عند تجاوز المبلغ (ج) — اتركيه فارغاً للتعطيل
              </span>
              <input
                type="number"
                min={1}
                value={threshold}
                onChange={(event) => setThreshold(event.target.value)}
                className="input-field max-w-xs"
                placeholder="مثال: 1500"
              />
            </label>

            <div className="max-h-96 overflow-y-auto rounded-brand border border-gray-100">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-gray-50 text-right text-xs text-gray-600">
                  <tr>
                    <th className="px-3 py-2">المحافظة</th>
                    <th className="px-3 py-2">السعر (ج)</th>
                    <th className="px-3 py-2">الافتراضي</th>
                  </tr>
                </thead>
                <tbody>
                  {EGYPT_PROVINCES.map((province) => {
                    const changed = rates[province] !== EGYPT_SHIPPING_RATES[province]
                    return (
                      <tr key={province} className="border-t border-gray-100">
                        <td className="px-3 py-1.5 font-medium text-gray-800">{province}</td>
                        <td className="px-3 py-1.5">
                          <input
                            type="number"
                            min={0}
                            value={rates[province]}
                            onChange={(event) =>
                              setRates((current) => ({
                                ...current,
                                [province]: Number(event.target.value),
                              }))
                            }
                            className={`input-field max-w-32 py-1 ${changed ? "border-amber-400 bg-amber-50" : ""}`}
                            aria-label={`سعر الشحن إلى ${province}`}
                          />
                        </td>
                        <td className="px-3 py-1.5 text-xs text-gray-500">
                          {EGYPT_SHIPPING_RATES[province]} ج
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-end gap-3">
              <StatusLine status={statuses.shipping} />
              <button
                type="button"
                onClick={handleSaveShipping}
                disabled={statuses.shipping?.state === "saving"}
                className="btn-primary px-5 py-1.5 text-xs disabled:opacity-50"
              >
                {statuses.shipping?.state === "saving" ? "جاري الحفظ..." : "حفظ إعدادات الشحن"}
              </button>
            </div>
          </section>

          {/* الدفع */}
          <section className="card" aria-labelledby="payment-title">
            <h2 id="payment-title" className="text-lg font-bold text-primary-950">الدفع</h2>
            <p className="mt-1 text-sm text-gray-600">
              فعّلي أو أوقفي طرق الدفع، وحدّثي بيانات التحويل للمحافظ الإلكترونية.
            </p>

            <div className="mt-4 flex flex-wrap gap-6">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={payment.codEnabled}
                  onChange={(event) =>
                    setPayment((current) => ({ ...current, codEnabled: event.target.checked }))
                  }
                  className="h-4 w-4"
                />
                الدفع عند الاستلام (COD)
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={payment.walletEnabled}
                  onChange={(event) =>
                    setPayment((current) => ({ ...current, walletEnabled: event.target.checked }))
                  }
                  className="h-4 w-4"
                />
                المحافظ الإلكترونية
              </label>
            </div>
            {!payment.codEnabled && !payment.walletEnabled ? (
              <p className="mt-2 text-xs font-bold text-red-700">
                يجب تفعيل طريقة دفع واحدة على الأقل — سيُعاد تفعيل الدفع عند الاستلام تلقائياً.
              </p>
            ) : null}

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <label className="block text-sm">
                <span className="mb-1 block text-xs font-medium text-gray-600">رقم المحفظة</span>
                <input
                  value={payment.walletNumber}
                  onChange={(event) =>
                    setPayment((current) => ({ ...current, walletNumber: event.target.value }))
                  }
                  className="input-field numeric"
                  dir="ltr"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block text-xs font-medium text-gray-600">اسم المستفيد</span>
                <input
                  value={payment.walletName}
                  onChange={(event) =>
                    setPayment((current) => ({ ...current, walletName: event.target.value }))
                  }
                  className="input-field"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block text-xs font-medium text-gray-600">قنوات المحافظ</span>
                <input
                  value={payment.walletChannels}
                  onChange={(event) =>
                    setPayment((current) => ({ ...current, walletChannels: event.target.value }))
                  }
                  className="input-field"
                />
              </label>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-end gap-3">
              <StatusLine status={statuses.payment} />
              <button
                type="button"
                onClick={handleSavePayment}
                disabled={statuses.payment?.state === "saving"}
                className="btn-primary px-5 py-1.5 text-xs disabled:opacity-50"
              >
                {statuses.payment?.state === "saving" ? "جاري الحفظ..." : "حفظ إعدادات الدفع"}
              </button>
            </div>
          </section>

          {/* بيانات المتجر */}
          <section className="card" aria-labelledby="store-info-title">
            <h2 id="store-info-title" className="text-lg font-bold text-primary-950">بيانات المتجر</h2>
            <p className="mt-1 text-sm text-gray-600">
              رقم واتساب الرسمي وروابط السوشيال ميديا — تظهر في الهيدر والفوتر وصفحة التواصل.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <label className="block text-sm">
                <span className="mb-1 block text-xs font-medium text-gray-600">رقم واتساب</span>
                <input
                  value={content.whatsappNumber}
                  onChange={(event) =>
                    setContent((current) => ({ ...current, whatsappNumber: event.target.value }))
                  }
                  className="input-field numeric"
                  dir="ltr"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block text-xs font-medium text-gray-600">رابط إنستغرام</span>
                <input
                  value={content.instagramUrl}
                  onChange={(event) =>
                    setContent((current) => ({ ...current, instagramUrl: event.target.value }))
                  }
                  className="input-field"
                  dir="ltr"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block text-xs font-medium text-gray-600">رابط فيسبوك</span>
                <input
                  value={content.facebookUrl}
                  onChange={(event) =>
                    setContent((current) => ({ ...current, facebookUrl: event.target.value }))
                  }
                  className="input-field"
                  dir="ltr"
                />
              </label>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-end gap-3">
              <StatusLine status={statuses.store} />
              <button
                type="button"
                onClick={handleSaveStoreInfo}
                disabled={statuses.store?.state === "saving"}
                className="btn-primary px-5 py-1.5 text-xs disabled:opacity-50"
              >
                {statuses.store?.state === "saving" ? "جاري الحفظ..." : "حفظ بيانات المتجر"}
              </button>
            </div>
          </section>

          {/* السياسات */}
          <section className="card" aria-labelledby="policies-title">
            <h2 id="policies-title" className="text-lg font-bold text-primary-950">السياسات</h2>
            <p className="mt-1 text-sm text-gray-600">
              نص إضافي يظهر أعلى قسم السياسة المقابل في صفحة «الشحن والسياسات». اتركيه
              فارغاً للإبقاء على النص الافتراضي.
            </p>
            <div className="mt-4 space-y-4">
              <label className="block text-sm">
                <span className="mb-1 block text-xs font-medium text-gray-600">سياسة الشحن</span>
                <textarea
                  value={content.policyShipping}
                  onChange={(event) =>
                    setContent((current) => ({ ...current, policyShipping: event.target.value }))
                  }
                  className="input-field min-h-20"
                  rows={3}
                  placeholder="مثال: الشحن خلال 2–5 أيام عمل لكل المحافظات."
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block text-xs font-medium text-gray-600">الاستبدال والإرجاع</span>
                <textarea
                  value={content.policyReturn}
                  onChange={(event) =>
                    setContent((current) => ({ ...current, policyReturn: event.target.value }))
                  }
                  className="input-field min-h-20"
                  rows={3}
                  placeholder="مثال: الاستبدال خلال 7 أيام للعبوة المغلقة."
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block text-xs font-medium text-gray-600">الأسئلة الشائعة</span>
                <textarea
                  value={content.policyFaq}
                  onChange={(event) =>
                    setContent((current) => ({ ...current, policyFaq: event.target.value }))
                  }
                  className="input-field min-h-24"
                  rows={4}
                  placeholder="سؤال وجواب مختصر يظهر أعلى قسم الأسئلة الشائعة."
                />
              </label>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-end gap-3">
              <StatusLine status={statuses.policies} />
              <button
                type="button"
                onClick={handleSavePolicies}
                disabled={statuses.policies?.state === "saving"}
                className="btn-primary px-5 py-1.5 text-xs disabled:opacity-50"
              >
                {statuses.policies?.state === "saving" ? "جاري الحفظ..." : "حفظ نصوص السياسات"}
              </button>
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}
