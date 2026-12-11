import { useCart } from "@/lib/cart/cart"
import { calculateSubtotal, calculateCartShipping, calculateFinalTotal, EgyptProvince } from "@/lib/pricing/pricing"
import { applyCouponToCart, validateCoupon } from "@/lib/coupons/coupons"
import { incrementCouponUsage } from "@/lib/coupons/coupons"
import { useState, useEffect } from "react"

interface CartItem {
  id: number
  type: 'product' | 'package'
  name_ar: string
  price: number
  quantity: number
  weight: number | null
  metadata_json: string | null
}

export default function CheckoutPage() {
  const cartState = useCart()
  const [formData, setFormData] = useState<{
    full_name_ar: string
    full_name_en: string
    email: string
    phone: string
    province: EgyptProvince
    payment_method: 'cod' | 'wallet'
    wallet_number: string
    notes_ar: string
  }>({
    full_name_ar: '',
    full_name_en: '',
    email: '',
    phone: '',
    province: 'الرياض',
    payment_method: 'cod',
    wallet_number: '',
    notes_ar: '',
  })

  const [couponCode, setCouponCode] = useState<string>('')
  const [couponError, setCouponError] = useState<string>('')
  const [couponDiscount, setCouponDiscount] = useState<number>(0)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Calculate cart totals
  const subtotal = cartState.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  )

  // Calculate shipping
  const shipping = calculateCartShipping(cartState.items.map((i: any) => ({
    price: i.price,
    metadata_json: i.metadata_json,
    quantity: i.quantity,
  })))

  // Calculate totals
  const totalBeforeCoupon = subtotal + shipping.price
  const totalAfterShipping = totalBeforeCoupon

  // Coupon handling
  useEffect(() => {
    if (couponCode) {
      const result = validateCoupon(couponCode, cartState.totalBeforeDiscount)
      if (result.isValid) {
        setCouponDiscount(result.discountAmount)
        setCouponError('')
        // Increment usage after validation
        incrementCouponUsage(couponCode)
      } else {
        setCouponError(result.error || 'كوبون غير صالح')
        setCouponDiscount(0)
      }
    }
  }, [couponCode])

  // Apply coupon to cart totals
  const finalTotal = calculateFinalTotal(totalAfterShipping, couponDiscount)

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      // Create order
      const orderNumber = `ORDER-${new Date().toISOString().slice(0, 10)}-${Math.floor(1000 + Math.random() * 9000)}`

      const newOrder = {
        id: Date.now(),
        user_id: 0, // Guest — no user ID
        brand_id: 'mirad',
        status: 'pending',
        payment_method: formData.payment_method,
        payment_status: 'pending',
        subtotal: cartState.totalBeforeDiscount,
        discount_amount: couponDiscount,
        shipping_amount: shipping.price,
        total_amount: finalTotal,
        province: formData.province,
        city: '',
        address_detail: '',
        postal_code: '',
        customer_name_ar: formData.full_name_ar,
        customer_name_en: formData.full_name_en,
        customer_phone: formData.phone,
        notes_ar: formData.notes_ar,
        coupon_code: couponCode,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }

      // In real app, would save to DB via API
      // For now, just store in localStorage
      const orders = JSON.parse(localStorage.getItem('mirad_orders') || '[]')
      orders.unshift(newOrder)
      localStorage.setItem('mirad_orders', JSON.stringify(orders))

      // Increment coupon usage if applied
      if (couponCode) {
        incrementCouponUsage(couponCode)
      }

      // Clear cart
      // cartInstance.clearCart() — would use context

      // Redirect to order success page
      // window.location.href = `/order-success/${orderNumber}`
      alert('تم نجاح طلبك!\nرقم الطلب: ' + orderNumber)
    } catch (error) {
      console.error('Checkout error:', error)
      alert('حدث خطأ أثناء معالجة الطلب، يرجى المحاولة مرة أخرى')
    } finally {
      setIsSubmitting(false)
    }
  }

  // If cart is empty, redirect
  if (cartState.itemCount === 0) {
    return (
      <div className="arabic min-h-screen flex items-center justify-center px-4">
        <p className="text-xl text-gray-600">
          السلة فارغة، يرجى إضافة منتجات لإتمام الطلب
        </p>
      </div>
    )
  }

  return (
    <main className="arabic">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-6 arabic">
          إنهاء عملية الشراء
        </h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Customer Information */}
          <div>
            <h2 className="font-bold text-lg mb-4 arabic">
              بيانات العميلة
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
                  الاسم الكامل (العربي)
                </label>
                <input
                  type="text"
                  value={formData.full_name_ar}
                  onChange={(e) =>
                    setFormData({ ...formData, full_name_ar: e.target.value })}
                  className="w-full px-3 py-2 border rounded text-arabic"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
                  الاسم الإنجليزي (اختياري)
                </label>
                <input
                  type="text"
                  value={formData.full_name_en}
                  onChange={(e) =>
                    setFormData({ ...formData, full_name_en: e.target.value })}
                  className="w-full px-3 py-2 border rounded text-arabic"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
                  البريد الإلكتروني
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 border rounded text-arabic"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
                  رقم الهاتف
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-3 py-2 border rounded text-arabic"
                  required
                />
              </div>
            </div>
          </div>

          {/* Shipping Address */}
          <div>
            <h2 className="font-bold text-lg mb-4 arabic">
              عنوان الشحن
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
                  المحافظة
                </label>
                <select
                  value={formData.province}
                  onChange={(e) => setFormData({ ...formData, province: e.target.value as EgyptProvince })}
                  className="w-full px-3 py-2 border rounded text-arabic"
                >
                  <option value="الرياض">الرياض</option>
                  <option value="جدة">جدة</option>
                  <option value="المدينة المنورة">المدينة المنورة</option>
                  <option value="الدمام">الدمام</option>
                  <option value="مكة المكرمة">مكة المكرمة</option>
                </select>
              </div>
              <div>
                {/*Coupon Section */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
                    كوبون خصم (اختياري)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      onBlur={() => validateCoupon(couponCode, cartState.totalBeforeDiscount)}
                      className="w-full px-3 py-2 border rounded text-arabic pl-10"
                      placeholder="كود الكوبون"
                    />
                    {couponError && (
                      <p className="absolute right-2 top-1/2 -translate-y-1/2 text-sm text-red-600">
                        {couponError}
                      </p>
                    )}
                  </div>
                  {couponDiscount > 0 && (
                    <p className="mt-2 arabic">
                      خصم {couponDiscount} ر.س (تم التطبيق)
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div>
            <h2 className="font-bold text-lg mb-4 arabic">
              طريقة الدفع
            </h2>
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 arabic cursor-pointer select-none">
                  <input
                    type="radio"
                    name="payment"
                    value="cod"
                    checked={formData.payment_method === 'cod'}
                    onChange={() => setFormData({ ...formData, payment_method: 'cod' })}
                    className="w-4 h-4 rounded border-gray-500 focus:ring-primary-600"
                  />
                  الدفع عند الاستلام (Cash on Delivery)
                </label>
                <p className="mt-1 text-sm text-gray-500 arabic">
                  دفع المبلغ عند استلام الطلب من قبل العميلة
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 arabic cursor-pointer select-none">
                  <input
                    type="radio"
                    name="payment"
                    value="wallet"
                    checked={formData.payment_method === 'wallet'}
                    onChange={() => setFormData({ ...formData, payment_method: 'wallet' })}
                    className="w-4 h-4 rounded border-gray-500 focus:ring-primary-600"
                  />
                  المحافظ الإلكترونية
                </label>
                <p className="mt-1 text-sm text-gray-500 arabic">
                  تحويل المبلغ لحافظة إلكترونية وإرفاق صورة الإيصال
                </p>
                {formData.payment_method === 'wallet' && (
                  <div className="mt-3 p-3 border rounded bg-gray-50">
                    <label className="block text-sm font-medium text-gray-700 mb-1 arabic">
                      رقم المحفظة
                    </label>
                    <input
                      type="text"
                      value={formData.wallet_number}
                      onChange={(e) =>
                        setFormData({ ...formData, wallet_number: e.target.value })}
                      className="w-full px-3 py-2 border rounded text-arabic"
                      placeholder="رقم المحفظة (مثلاً: PayPal, Mada ending...)"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
              ملاحظات (اختيارية)
            </label>
            <textarea
              value={formData.notes_ar}
              onChange={(e) =>
                setFormData({ ...formData, notes_ar: e.target.value })}
              className="w-full px-3 py-2 border rounded h-24 text-arabic"
              placeholder="أي ملاحظات خاصة بالطلب..."
              rows={3}
            ></textarea>
          </div>

          {/* Order Summary */}
          <div>
            <h2 className="font-bold text-lg mb-4 arabic">
              ملخص الطلب
            </h2>
            <div className="arabic space-y-3">
              <p className="text-gray-600">
                إجمالي المنتجات: {cartState.itemCount} item(s)
              </p>
              <p className="text-gray-600">
                سعر المنتج قبل الشحن: {subtotal} ر.س
              </p>
              {shipping.isFree ? (
                <p className="text-green-600">
                  الشحن: مجاني
                </p>
              ) : (
                <p className="text-gray-600">
                  الشحن إلى {shipping.province}: {shipping.price} ر.س
                </p>
              )}
              {couponDiscount > 0 && (
                <p className="text-gray-600">
                  خصم الكوبون: -{couponDiscount} ر.س
                </p>
              )}
              <p className="font-bold text-xl arabic">
                الإجمالي: {finalTotal} ر.س
              </p>
            </div>
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-primary-600 text-white px-6 py-3 rounded text-lg hover:bg-primary-500 transition-colors disabled:bg-gray-400"
          >
            {isSubmitting
              ? <span className="inline-block animate-spin h-4 w-4 mr-2"></span>
              : 'تأكيد الطلب'}
          </button>
        </form>
      </div>
    </main>
  )
}