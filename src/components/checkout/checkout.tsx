"use client"

import Link from "next/link"
import { useEffect, useMemo, useRef, useState } from "react"
import {
  clearCart,
  getCartSubtotal,
  getPhysicalSubtotal,
  hasFreeShippingItem,
  useCart,
} from "@/lib/cart/cart"
import {
  calculateShipping,
  EGYPT_PROVINCES,
  formatEGP,
  readShippingSettings,
} from "@/lib/shipping/egypt"
import {
  incrementCouponUsage,
  readAppliedCoupon,
  setAppliedCoupon,
  validateCoupon,
} from "@/lib/coupons/coupons"
import {
  fileToDataUrl,
  getCustomerByPhone,
  normalizePhone,
  placeOrder,
  syncOrder,
  type CustomerProfile,
  type OrderRecord,
  type PaymentMethod,
} from "@/lib/checkout/orders"
import { BRANDS, brandScopedKey } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"
import { readStoreContent, whatsAppUrlFrom } from "@/lib/store/settings"
import { getPageField, usePageField } from "@/lib/store/page-content"
import { renderMessageTemplate } from "@/lib/store/message-templates"
import { classifyOrder } from "@/lib/admin/order-classification"
import { readPaymentSettings } from "@/lib/checkout/payment-config"

const PROVINCE_STORAGE_KEY = "mirad_cart_province"
const PENDING_KEY = "mirad_checkout_pending"

type CheckoutForm = {
  name: string
  phone: string
  email: string
  province: string
  city: string
  address: string
  notes: string
}

const EMPTY_FORM: CheckoutForm = {
  name: "",
  phone: "",
  email: "",
  province: "",
  city: "",
  address: "",
  notes: "",
}

function validatePhone(phone: string): boolean {
  const digits = normalizePhone(phone).replace(/\D/g, "")
  return digits.length >= 10
}

export default function CheckoutView() {
  const { cart, ready } = useCart()
  const [form, setForm] = useState<CheckoutForm>(EMPTY_FORM)
  const [lookupPhone, setLookupPhone] = useState("")
  const [lookupMessage, setLookupMessage] = useState<string | null>(null)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash_on_delivery")
  const [walletReference, setWalletReference] = useState("")
  const [receiptDataUrl, setReceiptDataUrl] = useState<string | null>(null)
  const [receiptName, setReceiptName] = useState("")
  const [receiptError, setReceiptError] = useState("")
  const [couponInput, setCouponInput] = useState("")
  const [appliedCoupon, setAppliedCouponState] = useState<string | null>(null)
  const [couponMessage, setCouponMessage] = useState<{ type: "error" | "success"; text: string } | null>(null)
  const [agree, setAgree] = useState(false)
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [deliveryNote, setDeliveryNote] = useState("")
  const submittingRef = useRef(false)
  const { brand, ready: brandReady } = useActiveBrand()
  const activeBrandName = BRANDS[brand ?? "mirad"].nameAr
  // بيانات الدفع المعلّقة معزولة لكل براند حتى لا تنتقل بين المتجرين.
  const pendingKey = brandScopedKey(PENDING_KEY, brand ?? "mirad")
  const confirmCta = usePageField("cart", "confirmCta")
  const [syncFailed, setSyncFailed] = useState(false)
  const [syncError, setSyncError] = useState<string | null>(null)
  const [retryingSync, setRetryingSync] = useState(false)
  const [placedCustomer, setPlacedCustomer] = useState<CustomerProfile | null>(null)
  const [copied, setCopied] = useState(false)
  const [placedOrder, setPlacedOrder] = useState<OrderRecord | null>(null)
  const receiptInputRef = useRef<HTMLInputElement | null>(null)

  const paymentSettings = useMemo(() => readPaymentSettings(), [])
  const shippingSettings = useMemo(() => readShippingSettings(), [])

  // ضبط طريقة الدفع حسب ما هو مفعّل من الإعدادات
  useEffect(() => {
    if (paymentMethod === "cash_on_delivery" && !paymentSettings.codEnabled && paymentSettings.walletEnabled) {
      setPaymentMethod("wallet")
    }
    if (paymentMethod === "wallet" && !paymentSettings.walletEnabled && paymentSettings.codEnabled) {
      setPaymentMethod("cash_on_delivery")
    }
  }, [paymentMethod, paymentSettings])

  useEffect(() => {
    if (!ready || !brandReady) return
    try {
      const savedProvince = window.localStorage.getItem(PROVINCE_STORAGE_KEY)
      const savedCoupon = readAppliedCoupon()

      let savedForm: Partial<CheckoutForm> = {}
      const pending = window.localStorage.getItem(pendingKey)
      if (pending) savedForm = JSON.parse(pending) as Partial<CheckoutForm>

      setForm((previous) => ({
        ...previous,
        ...savedForm,
        province:
          savedProvince && (EGYPT_PROVINCES as readonly string[]).includes(savedProvince)
            ? savedProvince
            : previous.province,
      }))

      if (savedCoupon) {
        setAppliedCouponState(savedCoupon)
        setCouponInput(savedCoupon)
      }
    } catch {
      // تجاهل
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, brandReady, pendingKey])

  useEffect(() => {
    if (!ready || !brandReady) return
    try {
      window.localStorage.setItem(pendingKey, JSON.stringify(form))
    } catch {
      // تجاهل
    }
  }, [form, ready, brandReady, pendingKey])

  const subtotal = useMemo(() => getCartSubtotal(cart), [cart])
  const physicalSubtotal = useMemo(() => getPhysicalSubtotal(cart), [cart])
  const freeShippingItem = useMemo(() => hasFreeShippingItem(cart), [cart])
  const programOnly = useMemo(
    () =>
      cart.items.length > 0 &&
      cart.items.every((line) => line.section === "online-programs"),
    [cart],
  )
  const EGYPT_PHONE_REGEX = /^(010|011|012|015)\d{8}$/
  const normalizedPhone = String(form.phone ?? "").replace(/\D+/g, "")
  const isPhoneValid = EGYPT_PHONE_REGEX.test(normalizedPhone)

  const shipping = useMemo(
    () =>
      calculateShipping({
        province: form.province || null,
        subtotal: physicalSubtotal,
        hasFreeShippingItem: freeShippingItem,
        settings: shippingSettings,
      }),
    [form.province, physicalSubtotal, freeShippingItem, shippingSettings],
  )

  const couponValidation = useMemo(() => {
    if (!appliedCoupon) return null
    return validateCoupon(appliedCoupon, subtotal)
  }, [appliedCoupon, subtotal])
  const discount = couponValidation?.isValid ? couponValidation.discountAmount : 0
  const total = Math.max(0, subtotal - discount + shipping.amount)

  const updateField = (field: keyof CheckoutForm, value: string) => {
    setForm((previous) => ({ ...previous, [field]: value }))
  }

  const handleLookup = () => {
    const profile = getCustomerByPhone(lookupPhone)
    if (!profile) {
      setLookupMessage("لا يوجد طلب سابق بهذا الرقم — يمكنك المتابعة كزائرة دون أي مشكلة.")
      return
    }
    setForm((previous) => ({
      ...previous,
      name: profile.name || previous.name,
      phone: profile.phone || previous.phone,
      email: profile.email || previous.email,
      province: profile.province || previous.province,
      city: profile.city || previous.city,
      address: profile.address_detail || previous.address,
    }))
    setLookupMessage(`أهلاً بك مجدداً يا ${profile.name}. تم استرجاع بياناتك.`)
  }

  const handleApplyCoupon = () => {
    const validation = validateCoupon(couponInput, subtotal)
    if (!validation.isValid) {
      setCouponMessage({ type: "error", text: validation.error ?? "كود غير صالح" })
      setAppliedCouponState(null)
      setAppliedCoupon(null)
      return
    }
    const code = validation.coupon?.code ?? couponInput.trim().toUpperCase()
    setAppliedCouponState(code)
    setCouponInput(code)
    setAppliedCoupon(code)
    setCouponMessage({ type: "success", text: `تم تطبيق خصم ${formatEGP(validation.discountAmount)}` })
  }

  const handleRemoveCoupon = () => {
    setAppliedCouponState(null)
    setAppliedCoupon(null)
    setCouponInput("")
    setCouponMessage(null)
  }

  const handleReceipt = async (file: File | undefined) => {
    setReceiptError("")
    if (!file) {
      setReceiptDataUrl(null)
      setReceiptName("")
      return
    }
    try {
      const dataUrl = await fileToDataUrl(file)
      setReceiptDataUrl(dataUrl)
      setReceiptName(file.name)
    } catch (err) {
      setReceiptDataUrl(null)
      setReceiptName("")
      setReceiptError(err instanceof Error ? err.message : "تعذّر رفع الصورة")
    }
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")

    if (cart.items.length === 0) {
      setError("سلتك فارغة، أضيفي منتجاً أولاً.")
      return
    }
    if (!form.name.trim()) {
      setError("اكتبي الاسم الكامل.")
      return
    }
    if (!validatePhone(form.phone)) {
      setError("اكتبي رقم هاتف صحيح (11 رقماً على الأقل).")
      return
    }
    if (!programOnly && !form.province) {
      setError("اختاري المحافظة لحساب الشحن.")
      return
    }
    if (!programOnly && !form.address.trim()) {
      setError("اكتبي العنوان بالتفصيل (الشارع/العلامة المميزة).")
      return
    }
    if (paymentMethod === "wallet" && !receiptDataUrl) {
      setError("أرفقي صورة إيصال التحويل، أو اختاري الدفع عند الاستلام.")
      return
    }
    if (!agree) {
      setError("يرجى الموافقة على سياسة الشحن والاستبدال.")
      return
    }
    if (paymentMethod === "cash_on_delivery" && !paymentSettings.codEnabled) {
      setError("الدفع عند الاستلام غير مفعّل حالياً، اختاري المحافظ الإلكترونية.")
      return
    }
    if (paymentMethod === "wallet" && !paymentSettings.walletEnabled) {
      setError("الدفع بالمحافظ الإلكترونية غير مفعّل حالياً، اختاري الدفع عند الاستلام.")
      return
    }

    if (submittingRef.current) return
    submittingRef.current = true
    setSubmitting(true)
    setSyncFailed(false)
    try {
      const { order, customer, synced, syncError: orderSyncError } = await placeOrder({
        customer_name_ar: form.name.trim(),
        customer_phone: form.phone.trim(),
        customer_email: form.email.trim(),
        province: form.province,
        city: form.city.trim(),
        address_detail: form.address.trim(),
        notes_ar: form.notes.trim(),
        delivery_notes: deliveryNote.trim() || undefined,
        payment_method: paymentMethod,
        payment_reference: paymentMethod === "wallet" ? walletReference.trim() || null : null,
        receipt_data_url: paymentMethod === "wallet" ? receiptDataUrl : null,
        coupon_code: appliedCoupon,
        items: cart.items,
        subtotal,
        discount_amount: discount,
        shipping_amount: shipping.amount,
        total_amount: total,
      })

      if (appliedCoupon) incrementCouponUsage(appliedCoupon)
      clearCart()
      setAppliedCoupon(null)
      try {
        window.localStorage.removeItem(pendingKey)
      } catch {
        // تجاهل
      }
      setPlacedOrder(order)
      setPlacedCustomer(customer)
      setSyncFailed(!synced)
      setSyncError(orderSyncError)
      window.scrollTo({ top: 0, behavior: "smooth" })
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ أثناء تسجيل الطلب، حاولي مرة أخرى.")
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  const handleRetrySync = async () => {
    if (!placedOrder || retryingSync) return
    setRetryingSync(true)
    setSyncError(null)
    const result = await syncOrder(placedOrder, placedCustomer)
    setRetryingSync(false)
    setSyncFailed(!result.ok)
    setSyncError(result.ok ? null : result.error ?? "تعذّر إرسال الطلب. حاولي مرة أخرى.")
  }

  const handleCopyOrderNumber = async () => {
    if (!placedOrder) return
    const value = placedOrder.order_number
    let ok = false
    try {
      await navigator.clipboard.writeText(value)
      ok = true
    } catch {
      // احتياط للمتصفحات القديمة أو غير الآمنة
      try {
        const area = document.createElement("textarea")
        area.value = value
        area.style.position = "fixed"
        area.style.opacity = "0"
        document.body.appendChild(area)
        area.select()
        ok = document.execCommand("copy")
        document.body.removeChild(area)
      } catch {
        ok = false
      }
    }
    setCopied(ok)
    if (ok) window.setTimeout(() => setCopied(false), 2000)
  }

  if (placedOrder) {
    const placedChannel = classifyOrder(placedOrder)
    const needsProgramFollowUp = placedChannel === "online" || placedChannel === "mixed"
    const programName = placedOrder.items.map((line) => line.name).join(" + ") || "طلب المتجر"
    const renderedTemplate = renderMessageTemplate(
      getPageField("whatsapp", "orderConfirmation"),
      {
        "اسم_العميلة": placedOrder.customer_name_ar || "عميلة",
        "البرنامج": programName,
        "رقم_الطلب": placedOrder.order_number,
        "رقم_الأسبوع": "1",
      },
    )
    const whatsappMessage = `${syncFailed ? "طلب لم يصل للنظام بعد — " : ""}${renderedTemplate}${
      needsProgramFollowUp
        ? " أرسل لكم تفاصيل البرنامج (Google Form / InBody) عند الحاجة."
        : ""
    }`
    const whatsappHref = `${whatsAppUrlFrom(readStoreContent().whatsappNumber)}?text=${encodeURIComponent(whatsappMessage)}`
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-brand border border-primary-200 bg-white p-8 shadow-sm">
          <div className="text-center">
            <span
              className={`inline-flex h-16 w-16 items-center justify-center rounded-full text-3xl ${
                syncFailed ? "bg-amber-100 text-amber-800" : "bg-primary-100 text-primary-900"
              }`}
              aria-hidden="true"
            >
              {syncFailed ? "!" : "✓"}
            </span>
            <h1 className="mt-4 text-3xl font-bold text-primary-950">
              {syncFailed ? "طلبك في أمان" : "تم تسجيل طلبك بنجاح"}
            </h1>
            <p className="mt-2 text-sm leading-7 text-gray-600">
              {syncFailed
                ? "استلمنا بياناتك على هذا الجهاز، لكن تأكيد الطلب في المتجر لم يكتمل بعد. أعيدي الإرسال بضغطة واحدة، أو أرسلي الطلب لنا عبر واتساب وسنؤكده لك."
                : `وصل طلبك إلى ${BRANDS[placedOrder.brand_id].nameAr} مباشرة وحُفظ في المتجر، ولا تحتاجين لأي تأكيد على واتساب. سنبدأ تجهيزه ونتواصل معك عند الشحن.`}
            </p>
          </div>

          {syncFailed ? (
            <div className="mt-5 rounded-brand border border-amber-300 bg-amber-50 p-4 text-sm leading-7 text-amber-900">
              <p className="font-bold">تعذّر تأكيد الطلب الآن.</p>
              <p className="mt-1">
                {syncError ??
                  "احتفظي برقم الطلب وحاولي مرة أخرى بعد لحظات، أو أرسليه لنا عبر واتساب لتأكيده."}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleRetrySync()}
                  disabled={retryingSync}
                  className="rounded-brand bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-50"
                >
                  {retryingSync ? "جارٍ الإرسال..." : "إعادة إرسال الطلب"}
                </button>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-brand bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700"
                >
                  إرسال الطلب عبر واتساب
                </a>
              </div>
            </div>
          ) : null}

          <div className="mt-6 rounded-brand bg-primary-50 p-4 text-center">
            <p className="text-sm text-primary-800">
              {syncFailed ? "رقم الطلب المؤقت" : "رقم الطلب"}
            </p>
            <p className="numeric mt-1 text-2xl font-bold text-primary-950">{placedOrder.order_number}</p>
            <button
              type="button"
              onClick={() => void handleCopyOrderNumber()}
              className="mt-2 rounded-brand border border-primary-300 bg-white px-3 py-1 text-xs font-bold text-primary-800 transition-colors hover:bg-primary-100"
            >
              {copied ? "تم النسخ" : "نسخ رقم الطلب"}
            </button>
            {needsProgramFollowUp ? (
              <p className="mt-2 text-xs leading-6 text-primary-800">
                برنامج أونلاين: أرسلي Google Form وصورة InBody عند التواصل.
              </p>
            ) : null}
          </div>

          <dl className="mt-6 space-y-2 border-t border-black/5 pt-4 text-sm">
            {placedOrder.items.map((line) => (
              <div key={`${line.type}-${line.id}-${line.variantId}`} className="flex items-center justify-between gap-3">
                <dt className="text-gray-700">
                  <span className="rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-bold text-primary-800">
                    {BRANDS[placedOrder.brand_id].nameAr}
                  </span>{" "}
                  {line.name} <span className="text-xs text-gray-500">({line.variantLabel}) × {line.quantity}</span>
                </dt>
                <dd className="font-bold text-primary-950">{formatEGP(line.lineTotal)}</dd>
              </div>
            ))}
            <div className="flex items-center justify-between border-t border-black/5 pt-2">
              <dt className="text-gray-600">الشحن</dt>
              <dd className="font-bold text-primary-950">
                {placedOrder.shipping_amount === 0 ? "مجاني" : formatEGP(placedOrder.shipping_amount)}
              </dd>
            </div>
            {placedOrder.discount_amount > 0 && (
              <div className="flex items-center justify-between">
                <dt className="text-gray-600">خصم الكوبون</dt>
                <dd className="font-bold text-primary-700">− {formatEGP(placedOrder.discount_amount)}</dd>
              </div>
            )}
            <div className="flex items-center justify-between border-t border-black/5 pt-2 text-base">
              <dt className="font-bold text-primary-950">الإجمالي</dt>
              <dd className="text-xl font-bold text-primary-900">{formatEGP(placedOrder.total_amount)}</dd>
            </div>
          </dl>

          {placedOrder.payment_method === "wallet" ? (
            <div className="mt-5 rounded-brand border border-accent-300 bg-accent-50 p-4 text-sm leading-7 text-gray-700">
              <p className="font-bold text-primary-900">الدفع بالمحفظة الإلكترونية</p>
              <p className="mt-1">
                حوّلي <strong>{formatEGP(placedOrder.total_amount)}</strong> إلى{" "}
                <span className="numeric font-bold" dir="ltr">{paymentSettings.walletNumber}</span>{" "}
                ({paymentSettings.walletName}) عبر {paymentSettings.walletChannels}.
              </p>
              <p className="mt-1">يُرفع إيصال التحويل مع طلبك إن أمكن، وسيتم تأكيد الدفع من فريق {BRANDS[placedOrder.brand_id].nameAr}.</p>
            </div>
          ) : (
            <div className="mt-5 rounded-brand border border-accent-300 bg-accent-50 p-4 text-sm leading-7 text-gray-700">
              <p className="font-bold text-primary-900">الدفع عند الاستلام</p>
              <p className="mt-1">ادفعي المبلغ نقداً عند استلام الطلب من مندوب الشحن.</p>
            </div>
          )}

          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/products/"
              className="rounded-brand bg-primary-800 px-6 py-3 text-center text-sm font-bold text-white transition-colors hover:bg-primary-700"
            >
              متابعة التسوق
            </Link>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-brand border border-primary-700 px-6 py-3 text-center text-sm font-bold text-primary-800 transition-colors hover:bg-primary-50"
            >
              واتساب برسالة جاهزة
            </a>
          </div>
          <p className="mt-3 text-center text-xs text-gray-500">
            {syncFailed
              ? "أعيدي المحاولة أو أرسليه عبر واتساب لتأكيده بأسرع وقت."
              : "احتفظي برقم الطلب للمتابعة. يمكنك أيضاً استرجاع بياناتك برقم الهاتف في طلبك القادم."}
          </p>
        </div>
      </div>
    )
  }

  if (!ready) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <p className="text-center text-sm text-gray-500">جارٍ تحميل بيانات الطلب…</p>
      </div>
    )
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-primary-950">لا يوجد ما يمكن إتمامه الآن</h1>
        <p className="mt-3 text-sm text-gray-600">سلتك فارغة، أضيفي منتجاً أو باكدجاً ثم عودي لإتمام الطلب.</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/products/" className="rounded-brand bg-primary-800 px-6 py-3 text-sm font-bold text-white hover:bg-primary-700">
            تصفّحي المنتجات
          </Link>
          <Link href="/packages/" className="rounded-brand border border-primary-700 px-6 py-3 text-sm font-bold text-primary-800 hover:bg-primary-50">
            تصفّحي الباكدجات
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <form onSubmit={handleSubmit} data-checkout-form className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* استرجاع البيانات */}
          <section className="rounded-brand border border-black/5 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-primary-950">لديك طلب سابق؟ (اختياري)</h2>
            <p className="mt-1 text-xs text-gray-500">
              لا تحتاجين إنشاء حساب. أدخلي رقم هاتفك لاسترجاع بياناتك، أو تابعي كزائرة.
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                type="tel"
                value={lookupPhone}
                onChange={(event) => setLookupPhone(event.target.value)}
                placeholder="رقم الهاتف المستخدم سابقاً"
                className="input-field"
                dir="ltr"
              />
              <button
                type="button"
                onClick={handleLookup}
                className="shrink-0 rounded-brand border border-primary-700 px-4 py-2 text-sm font-bold text-primary-800 hover:bg-primary-50"
              >
                استرجاع بياناتي
              </button>
            </div>
            {lookupMessage && <p className="mt-2 text-xs font-bold text-primary-700">{lookupMessage}</p>}
          </section>

          {/* بيانات العميلة */}
          <section className="rounded-brand border border-black/5 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-primary-950">بيانات العميلة</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="mb-1 block font-bold text-primary-900">الاسم الكامل *</span>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(event) => updateField("name", event.target.value)}
                  className="input-field"
                  placeholder="اسمك الكامل"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block font-bold text-primary-900">رقم الهاتف / واتساب *</span>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(event) => updateField("phone", event.target.value)}
                  className="input-field numeric"
                  placeholder="01X XXXX XXXX"
                  dir="ltr"
                />
              </label>
              <label className="block text-sm sm:col-span-2">
                <span className="mb-1 block font-bold text-primary-900">البريد الإلكتروني (اختياري)</span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(event) => updateField("email", event.target.value)}
                  className="input-field numeric"
                  placeholder="name@example.com"
                  dir="ltr"
                />
              </label>
            </div>
          </section>

          {/* عنوان الشحن */}
          <section className="rounded-brand border border-black/5 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-primary-950">
              {programOnly ? "بيانات الحجز" : "عنوان الشحن"}
            </h2>
            {programOnly ? (
              <p className="mt-3 rounded-brand bg-primary-50 px-4 py-3 text-xs leading-6 text-primary-900">
                البرنامج أونلاين ولا يحتاج عنوان شحن. بعد تأكيد الحجز سنرسل لك Google Form
                لتسجيل بياناتك.
              </p>
            ) : null}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {!programOnly ? (
                <>
              <label className="block text-sm">
                <span className="mb-1 block font-bold text-primary-900">المحافظة *</span>
                <select
                  required
                  value={form.province}
                  onChange={(event) => updateField("province", event.target.value)}
                  className="input-field"
                >
                  <option value="">اختاري المحافظة</option>
                  {EGYPT_PROVINCES.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                <span className="mb-1 block font-bold text-primary-900">المدينة / المنطقة</span>
                <input
                  type="text"
                  value={form.city}
                  onChange={(event) => updateField("city", event.target.value)}
                  className="input-field"
                  placeholder="المدينة أو الحي"
                />
              </label>
              <label className="block text-sm sm:col-span-2">
                <span className="mb-1 block font-bold text-primary-900">العنوان بالتفصيل *</span>
                <textarea
                  required
                  value={form.address}
                  onChange={(event) => updateField("address", event.target.value)}
                  className="input-field min-h-20"
                  placeholder="الشارع، رقم العقار، الدور، أقرب علامة مميزة"
                  rows={3}
                />
              </label>
                </>
              ) : null}
              <label className="block text-sm sm:col-span-2">
                <span className="mb-1 block font-bold text-primary-900">ملاحظات (اختياري)</span>
                <textarea
                  value={form.notes}
                  onChange={(event) => updateField("notes", event.target.value)}
                  className="input-field min-h-16"
                  placeholder="أي ملاحظات خاصة بالطلب أو التغليف"
                  rows={2}
                />
              </label>
            </div>
          </section>

          {/* طريقة الدفع */}
          <section className="rounded-brand border border-black/5 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-primary-950">طريقة الدفع</h2>
            <div className="mt-4 space-y-3">
              {paymentSettings.codEnabled ? (
                <label className="flex cursor-pointer items-start gap-3 rounded-brand border border-black/10 p-3">
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === "cash_on_delivery"}
                    onChange={() => setPaymentMethod("cash_on_delivery")}
                    className="mt-1 h-4 w-4"
                  />
                  <span>
                    <span className="block text-sm font-bold text-primary-900">الدفع عند الاستلام</span>
                    <span className="block text-xs text-gray-600">ادفعي نقداً عند وصول الطلب.</span>
                  </span>
                </label>
              ) : null}

              {paymentSettings.walletEnabled ? (
                <label className="flex cursor-pointer items-start gap-3 rounded-brand border border-black/10 p-3">
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === "wallet"}
                    onChange={() => setPaymentMethod("wallet")}
                    className="mt-1 h-4 w-4"
                  />
                  <span>
                    <span className="block text-sm font-bold text-primary-900">المحافظ الإلكترونية</span>
                    <span className="block text-xs text-gray-600">{paymentSettings.walletChannels}</span>
                  </span>
                </label>
              ) : null}

              {!paymentSettings.codEnabled && !paymentSettings.walletEnabled ? (
                <p className="rounded-brand border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                  لا توجد طريقة دفع مفعّلة حالياً — تواصلي مع المتجر على واتساب.
                </p>
              ) : null}
            </div>

            {paymentMethod === "wallet" && paymentSettings.walletEnabled && (
              <div className="mt-4 rounded-brand border border-accent-300 bg-accent-50 p-4">
                <p className="text-sm text-gray-700">
                  حوّلي <strong>{formatEGP(total)}</strong> إلى{" "}
                  <span className="numeric font-bold" dir="ltr">{paymentSettings.walletNumber}</span>{" "}
                  ({paymentSettings.walletName})، ثم ارفعي صورة الإيصال.
                </p>
                <label className="mt-3 block text-sm">
                  <span className="mb-1 block font-bold text-primary-900">رقم المحفظة المحوّلة منها (اختياري)</span>
                  <input
                    type="text"
                    value={walletReference}
                    onChange={(event) => setWalletReference(event.target.value)}
                    className="input-field numeric"
                    placeholder="01X XXXX XXXX"
                    dir="ltr"
                  />
                </label>
                <div className="mt-3">
                  <span className="mb-1 block text-sm font-bold text-primary-900">صورة إيصال التحويل *</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={receiptInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(event) => handleReceipt(event.target.files?.[0])}
                      className="block w-full text-xs text-gray-600 file:mr-3 file:rounded-brand file:border-0 file:bg-primary-800 file:px-3 file:py-2 file:text-xs file:font-bold file:text-white"
                    />
                    {receiptDataUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setReceiptDataUrl(null)
                          setReceiptName("")
                          if (receiptInputRef.current) receiptInputRef.current.value = ""
                        }}
                        className="text-xs font-bold text-red-600 hover:underline"
                      >
                        إزالة الصورة
                      </button>
                    )}
                  </div>
                  {receiptError && <p className="mt-1 text-xs font-bold text-red-600">{receiptError}</p>}
                  {receiptDataUrl && (
                    <div className="mt-3">
                      <img
                        src={receiptDataUrl}
                        alt="معاينة إيصال التحويل"
                        className="h-40 w-auto rounded-brand border border-black/10 object-contain"
                      />
                      <p className="mt-1 text-xs text-gray-500">{receiptName}</p>
                    </div>
                  )}
                  <p className="mt-2 text-xs text-gray-500">
                    الحد الأقصى 5 ميجابايت. تُحفظ الصورة مع طلبك وتُرفع للـ API عند نشره.
                  </p>
                </div>
              </div>
            )}
          </section>

          {error && (
            <p className="rounded-brand border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700" role="alert">
              {error}
            </p>
          )}
        </div>

        {/* الملخص */}
        <aside className="space-y-4 lg:sticky lg:top-32 lg:self-start">
          <div className="rounded-brand border border-black/5 bg-white p-5 shadow-sm">
            <h2 className="text-xl font-bold text-primary-950">ملخص الطلب</h2>

            <ul className="mt-4 space-y-3">
              {cart.items.map((line) => (
                <li key={line.key} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-gray-700">
                    {line.name}
                    <span className="block text-xs text-gray-500">
                      {BRANDS[line.brand_id].nameAr} • {line.variantLabel} × {line.quantity}
                    </span>
                  </span>
                  <span className="font-bold text-primary-950">{formatEGP(line.unitPrice * line.quantity)}</span>
                </li>
              ))}
            </ul>

            <div className="mt-4">
              <span className="mb-1 block text-sm font-bold text-primary-900">كوبون خصم</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(event) => setCouponInput(event.target.value.toUpperCase())}
                  placeholder="كود الكوبون"
                  className="input-field"
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="shrink-0 rounded-brand bg-primary-800 px-4 py-2 text-sm font-bold text-white hover:bg-primary-700"
                >
                  تطبيق
                </button>
              </div>
              {couponMessage && (
                <p
                  className={`mt-2 text-xs font-bold ${
                    couponMessage.type === "success" ? "text-primary-700" : "text-red-600"
                  }`}
                  role="status"
                >
                  {couponMessage.text}
                </p>
              )}
              {appliedCoupon && (
                <div className="mt-2 flex items-center justify-between rounded-brand bg-primary-50 px-3 py-2 text-xs">
                  <span className="font-bold text-primary-800">مطبّق: {appliedCoupon}</span>
                  <button type="button" onClick={handleRemoveCoupon} className="text-red-600 hover:underline">
                    إزالة
                  </button>
                </div>
              )}
            </div>

            <dl className="mt-4 space-y-2 border-t border-black/5 pt-4 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-gray-600">المجموع الفرعي</dt>
                <dd className="font-bold text-primary-950">{formatEGP(subtotal)}</dd>
              </div>
              {discount > 0 && (
                <div className="flex items-center justify-between">
                  <dt className="text-gray-600">خصم الكوبون</dt>
                  <dd className="font-bold text-primary-700">− {formatEGP(discount)}</dd>
                </div>
              )}
              <div className="flex items-center justify-between">
                <dt className="text-gray-600">الشحن</dt>
                <dd className="font-bold text-primary-950">
                  {shipping.pending ? (
                    <span className="text-xs font-normal text-gray-500">اختاري المحافظة</span>
                  ) : shipping.isFree ? (
                    <span className="text-primary-700">مجاني</span>
                  ) : (
                    formatEGP(shipping.amount)
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between border-t border-black/5 pt-3 text-base">
                <dt className="font-bold text-primary-950">الإجمالي</dt>
                <dd className="text-xl font-bold text-primary-900">{formatEGP(total)}</dd>
              </div>
            </dl>

            <label className="mt-4 flex items-start gap-2 text-xs leading-6 text-gray-600">
              <input
                type="checkbox"
                checked={agree}
                onChange={(event) => setAgree(event.target.checked)}
                className="mt-1 h-4 w-4"
              />
              <span>
                أوافق على سياسة الشحن والاستبدال.{" "}
                <Link href="/policies/" className="font-bold text-primary-700 hover:underline">
                  اقرئيها هنا
                </Link>
                .
              </span>
            </label>

            <div className="mt-4 grid gap-2 rounded-brand border border-primary-100 bg-primary-50/70 p-3 text-[11px] leading-5 text-primary-900 sm:grid-cols-3">
              <p>
                <strong className="block font-bold">الدفع</strong>
                محافظ إلكترونية أو عند الاستلام.
              </p>
              <div className="rounded-lg border border-black/10 bg-stone-50 p-3">
                <p className="font-bold text-primary-950">
                  ملخص التكلفة: {formatEGP(subtotal)} منتجات + {programOnly ? "0 ج.م" : shipping.isFree ? "شحن مجاني" : formatEGP(shipping.amount)} شحن = <span className="numeric">{formatEGP(subtotal + (programOnly || shipping.isFree ? 0 : shipping.amount))}</span>
                </p>
                {normalizedPhone.length > 0 && !isPhoneValid && (
                  <p className="mt-1.5 text-amber-800 font-bold">
                    تنبيه: رقم الهاتف المصري يُفضّل أن يبدأ بـ 010 أو 011 أو 012 أو 015 ومكوّن من 11 رقماً.
                  </p>
                )}
              </div>
              <label className="block">
                <span className="mb-1 block font-bold text-primary-950">ملاحظة للتوصيل أو الهدية (اختياري)</span>
                <input
                  type="text"
                  value={deliveryNote}
                  onChange={(e) => setDeliveryNote(e.target.value)}
                  placeholder="مثال: تغليف هدية أو وقت مناسب للتواصل"
                  className="w-full rounded-brand border border-gray-300 px-3 py-2 text-xs text-gray-900"
                />
              </label>
              <p>
                <strong className="block font-bold">الشحن</strong>
                {programOnly
                  ? "برامج أونلاين بدون شحن محافظات."
                  : "يُحسب حسب المحافظة تلقائياً."}
              </p>
              <p>
                <strong className="block font-bold">التأكيد</strong>
                يُحفظ الطلب فوراً في نظام {activeBrandName} ويظهر رقمه بعد تأكيد الحفظ.
              </p>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="mt-4 w-full rounded-brand bg-primary-800 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-primary-700 disabled:opacity-60"
            >
              {submitting ? "جارٍ تسجيل الطلب…" : confirmCta}
            </button>
          </div>

          <div className="rounded-brand border border-accent-200 bg-accent-50 p-4 text-xs leading-6 text-gray-700">
            <p className="font-bold text-primary-900">الشحن إلى</p>
            <p className="mt-1">
              {programOnly
                ? "أونلاين — بدون شحن"
                : form.province
                  ? `${form.province} — ${shipping.isFree ? "مجاني" : formatEGP(shipping.amount)}`
                  : "لم تُختَر المحافظة بعد"}
            </p>
          </div>
        </aside>
      </form>
    </div>
  )
}
