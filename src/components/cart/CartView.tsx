"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { CartIcon } from "@/components/ui/Icons"
import { BRANDS } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"
import { usePageField } from "@/lib/store/page-content"
import {
  clearCart,
  getCartSavings,
  getCartSubtotal,
  getPhysicalSubtotal,
  hasFreeShippingItem,
  hasPhysicalItems,
  removeFromCart,
  updateCartQuantity,
  useCart,
} from "@/lib/cart/cart"
import {
  calculateShipping,
  EGYPT_PROVINCES,
  formatEGP,
  readShippingSettings,
  type EgyptProvince,
} from "@/lib/shipping/egypt"
import {
  readAppliedCoupon,
  setAppliedCoupon,
  validateCoupon,
} from "@/lib/coupons/coupons"

const PROVINCE_STORAGE_KEY = "mirad_cart_province"

export function CartView() {
  const { cart, ready } = useCart()
  const { brand } = useActiveBrand()
  const activeBrandName = BRANDS[brand ?? "mirad"].nameAr
  const [province, setProvince] = useState<string>("")
  const emptyTitle = usePageField("cart", "emptyTitle")
  const emptyBody = usePageField("cart", "emptyBody")
  const summaryTitle = usePageField("cart", "summaryTitle")
  const [couponInput, setCouponInput] = useState("")
  const [appliedCoupon, setAppliedCouponState] = useState<string | null>(null)
  const [couponMessage, setCouponMessage] = useState<{ type: "error" | "success"; text: string } | null>(null)

  const cartItemsCount = cart?.items?.length ?? 0
  useEffect(() => {
    if (!ready || cartItemsCount === 0) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ""
    }
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => window.removeEventListener("beforeunload", onBeforeUnload)
  }, [ready, cartItemsCount])

  useEffect(() => {
    try {
      const savedProvince = window.localStorage.getItem(PROVINCE_STORAGE_KEY)
      if (savedProvince && (EGYPT_PROVINCES as readonly string[]).includes(savedProvince)) {
        setProvince(savedProvince)
      }
      const savedCoupon = readAppliedCoupon()
      if (savedCoupon) {
        setAppliedCouponState(savedCoupon)
        setCouponInput(savedCoupon)
      }
    } catch {
      // تجاهل
    }
  }, [])

  useEffect(() => {
    if (!province) return
    try {
      window.localStorage.setItem(PROVINCE_STORAGE_KEY, province)
    } catch {
      // تجاهل
    }
  }, [province])

  const subtotal = useMemo(() => getCartSubtotal(cart), [cart])
  const physicalSubtotal = useMemo(() => getPhysicalSubtotal(cart), [cart])
  const hasPhysical = useMemo(() => hasPhysicalItems(cart), [cart])
  const savings = useMemo(() => getCartSavings(cart), [cart])
  const freeShippingItem = useMemo(() => hasFreeShippingItem(cart), [cart])
  const settings = useMemo(() => readShippingSettings(), [])
  const shipping = useMemo(
    () =>
      calculateShipping({
        province: province || null,
        subtotal: physicalSubtotal,
        hasFreeShippingItem: freeShippingItem,
        settings,
      }),
    [province, physicalSubtotal, freeShippingItem, settings],
  )

  const couponValidation = useMemo(() => {
    if (!appliedCoupon) return null
    return validateCoupon(appliedCoupon, subtotal)
  }, [appliedCoupon, subtotal])

  const discount = couponValidation?.isValid ? couponValidation.discountAmount : 0
  const total = Math.max(0, subtotal - discount + shipping.amount)
  const itemCount = cart.items.reduce((sum, line) => sum + line.quantity, 0)

  const handleApplyCoupon = () => {
    const validation = validateCoupon(couponInput, subtotal)
    if (!validation.isValid) {
      setCouponMessage({ type: "error", text: validation.error ?? "كود الكوبون غير صالح" })
      setAppliedCouponState(null)
      setAppliedCoupon(null)
      return
    }
    const code = validation.coupon?.code ?? couponInput.trim().toUpperCase()
    setAppliedCouponState(code)
    setCouponInput(code)
    setAppliedCoupon(code)
    setCouponMessage({
      type: "success",
      text: `تم تطبيق الكوبون: خصم ${formatEGP(validation.discountAmount)}`,
    })
  }

  const handleRemoveCoupon = () => {
    setAppliedCouponState(null)
    setAppliedCoupon(null)
    setCouponInput("")
    setCouponMessage(null)
  }

  const handleClearCart = () => {
    clearCart()
    setAppliedCouponState(null)
    setAppliedCoupon(null)
    setCouponInput("")
    setCouponMessage(null)
  }

  if (!ready) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <p className="text-center text-sm text-gray-500">جارٍ تحميل السلة…</p>
      </div>
    )
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <div className="rounded-brand border border-black/5 bg-white p-8 text-center shadow-sm">
          <CartIcon className="mx-auto h-12 w-12 text-primary-300" />
          <h2 className="mt-4 text-2xl font-bold text-primary-950">{emptyTitle}</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-gray-600">
            {emptyBody}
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
              تصفّحي الباكدجات
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="grid gap-8 lg:grid-cols-3">
        {/* العناصر */}
        <section className="lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-bold text-primary-950">
              منتجات السلة <span className="text-base font-normal text-gray-500">({itemCount} قطعة)</span>
            </h2>
            <button
              type="button"
              onClick={handleClearCart}
              className="text-sm font-bold text-red-600 hover:underline"
            >
              تفريغ السلة
            </button>
          </div>

          <ul className="space-y-4">
            {cart.items.map((line) => {
              const lineCompare = line.compareAtPrice && line.compareAtPrice > line.unitPrice
              return (
                <li
                  key={line.key}
                  className="flex flex-col gap-4 rounded-brand border border-black/5 bg-white p-4 shadow-sm sm:flex-row"
                >
                  <Link href={line.type === "package" ? `/packages/${line.id}/` : `/products/${line.id}/`} className="shrink-0">
                    <img
                      src={line.imageUrl}
                      alt={line.name}
                      className="h-24 w-24 rounded-brand object-cover sm:h-28 sm:w-28"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <Link
                          href={line.type === "package" ? `/packages/${line.id}/` : `/products/${line.id}/`}
                          className="text-base font-bold text-primary-950 hover:text-primary-600"
                        >
                          {line.name}
                        </Link>
                        <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-bold text-primary-800">
                          {line.variantLabel}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-gray-500">
                        {line.type === "package" ? "باكدج" : "منتج"} {BRANDS[line.brand_id].nameAr}
                        {line.sku ? ` • ${line.sku}` : ""}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(line.key, line.quantity - 1)}
                          className="flex h-9 w-9 items-center justify-center rounded-brand border border-black/10 text-lg font-bold text-primary-800 hover:bg-primary-50"
                          aria-label={`تقليل كمية ${line.name}`}
                        >
                          −
                        </button>
                        <span className="numeric min-w-8 text-center text-sm font-bold text-primary-950">
                          {line.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(line.key, line.quantity + 1)}
                          className="flex h-9 w-9 items-center justify-center rounded-brand border border-black/10 text-lg font-bold text-primary-800 hover:bg-primary-50"
                          aria-label={`زيادة كمية ${line.name}`}
                        >
                          +
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromCart(line.key)}
                          className="mr-2 text-xs font-bold text-red-600 hover:underline"
                        >
                          حذف
                        </button>
                      </div>

                      <div className="text-left sm:text-right">
                        <p className="text-lg font-bold text-primary-900">
                          {formatEGP(line.unitPrice * line.quantity)}
                        </p>
                        {lineCompare && (
                          <p className="text-xs text-gray-400 line-through">
                            {formatEGP((line.compareAtPrice ?? 0) * line.quantity)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/products/" className="text-sm font-bold text-primary-700 hover:underline">
              ← متابعة تصفّح المنتجات
            </Link>
            <Link href="/packages/" className="text-sm font-bold text-primary-700 hover:underline">
              ← متابعة تصفّح الباكدجات
            </Link>
          </div>
        </section>

        {/* الملخص */}
        <aside className="space-y-4">
          <div className="rounded-brand border border-black/5 bg-white p-5 shadow-sm">
            <h2 className="text-xl font-bold text-primary-950">{summaryTitle}</h2>

            {/* المحافظة */}
            {hasPhysical ? (
              <label className="mt-4 block text-sm">
                <span className="mb-1 block font-bold text-primary-900">محافظة الشحن</span>
                <select
                  value={province}
                  onChange={(event) => setProvince(event.target.value)}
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
            ) : (
              <p className="mt-4 rounded-brand bg-primary-50 px-3 py-2 text-xs font-bold text-primary-800">
                برامج أونلاين — لا تحتاج شحناً أو محافظة.
              </p>
            )}

            {/* الكوبون */}
            <div className="mt-4">
              <span className="mb-1 block text-sm font-bold text-primary-900">كوبون خصم</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(event) => setCouponInput(event.target.value.toUpperCase())}
                  placeholder="مثال: WELCOME10"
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
                  <span className="font-bold text-primary-800">كوبون مطبّق: {appliedCoupon}</span>
                  <button type="button" onClick={handleRemoveCoupon} className="text-red-600 hover:underline">
                    إزالة
                  </button>
                </div>
              )}
              {appliedCoupon && couponValidation && !couponValidation.isValid && (
                <p className="mt-2 text-xs font-bold text-red-600">{couponValidation.error}</p>
              )}
            </div>

            {/* الأرقام */}
            <dl className="mt-5 space-y-2 border-t border-black/5 pt-4 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-gray-600">المجموع الفرعي</dt>
                <dd className="font-bold text-primary-950">{formatEGP(subtotal)}</dd>
              </div>
              {savings > 0 && (
                <div className="flex items-center justify-between">
                  <dt className="text-gray-600">وفّرتِ</dt>
                  <dd className="font-bold text-accent-700">{formatEGP(savings)}</dd>
                </div>
              )}
              {discount > 0 && (
                <div className="flex items-center justify-between">
                  <dt className="text-gray-600">خصم الكوبون</dt>
                  <dd className="font-bold text-primary-700">− {formatEGP(discount)}</dd>
                </div>
              )}
              <div className="flex items-center justify-between">
                <dt className="text-gray-600">الشحن</dt>
                <dd className="font-bold text-primary-950">
                  {!hasPhysical ? (
                    <span className="text-primary-700">بدون شحن</span>
                  ) : shipping.pending ? (
                    <span className="text-xs font-normal text-gray-500">يُحسب بعد اختيار المحافظة</span>
                  ) : shipping.isFree ? (
                    <span className="text-primary-700">مجاني</span>
                  ) : (
                    formatEGP(shipping.amount)
                  )}
                </dd>
              </div>
              {shipping.isFree && shipping.freeReason === "package" && (
                <p className="rounded-brand bg-accent-50 px-3 py-2 text-xs font-bold text-accent-800">
                  لديك باكدج بشحن مجاني — الشحن على {activeBrandName}.
                </p>
              )}
              {shipping.isFree && shipping.freeReason === "threshold" && (
                <p className="rounded-brand bg-accent-50 px-3 py-2 text-xs font-bold text-accent-800">
                  وصلتِ لحد الشحن المجاني.
                </p>
              )}
              {settings.freeShippingThreshold !== null &&
                !shipping.isFree &&
                !freeShippingItem && (
                  <p className="text-xs text-gray-500">
                    أضيفي {formatEGP(Math.max(0, settings.freeShippingThreshold - physicalSubtotal))} للحصول
                    على شحن مجاني.
                  </p>
                )}
              <div className="flex items-center justify-between border-t border-black/5 pt-3 text-base">
                <dt className="font-bold text-primary-950">الإجمالي</dt>
                <dd className="text-xl font-bold text-primary-900">{formatEGP(total)}</dd>
              </div>
            </dl>

            <Link
              href="/checkout/"
              className="mt-5 block rounded-brand bg-primary-800 px-6 py-3 text-center text-sm font-bold text-white transition-colors hover:bg-primary-700"
            >
              إتمام الطلب
            </Link>
            {!province && (
              <p className="mt-2 text-center text-xs text-gray-500">
                يمكنك المتابعة، لكن اختيار المحافظة يحدد تكلفة الشحن بدقة.
              </p>
            )}
            <p className="mt-3 text-center text-[11px] leading-5 text-gray-500">
              إتمام الطلب لا يتطلب حساباً، ولن تحتاجي لتأكيده على واتساب.
            </p>
          </div>

          <div className="rounded-brand border border-accent-200 bg-accent-50 p-4 text-xs leading-6 text-gray-700">
            <p className="font-bold text-primary-900">طرق الدفع</p>
            <p className="mt-1">الدفع عند الاستلام، أو التحويل على المحافظ الإلكترونية مع رفع صورة الإيصال.</p>
          </div>
        </aside>
      </div>
    </div>
  )
}
