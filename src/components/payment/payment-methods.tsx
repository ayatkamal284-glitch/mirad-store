"use client"

/**
 * Payment Methods Component — Mirad Static Store
 * Radio buttons for COD vs Wallet, wallet number field
 * Receipt upload preview (local) — R2 upload handled separately
 * RTL compatible
 */

interface PaymentMethodsProps {
  paymentMethod: 'cod' | 'wallet'
  setPaymentMethod: (method: 'cod' | 'wallet') => void
  walletNumber: string
  setWalletNumber: (num: string) => void
  showReceiptPreview: boolean
  setShowReceiptPreview: (show: boolean) => void
  receiptBase64: string | null
  setReceiptBase64: (base64: string | null) => void
}

export const PaymentMethods: React.FC<PaymentMethodsProps> = ({
  paymentMethod,
  setPaymentMethod,
  walletNumber,
  setWalletNumber,
  showReceiptPreview,
  setShowReceiptPreview,
  receiptBase64,
  setReceiptBase64,
}) => {
  return (
    <div className="arabic">
      {/* Payment Method Selection */}
      <div className="grid grid-cols-1 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 cursor-pointer select-none">
            <input
              type="radio"
              name="payment"
              value="cod"
              checked={paymentMethod === 'cod'}
              onChange={() => setPaymentMethod('cod')}
              className="w-4 h-4 rounded border-gray-500 focus:ring-primary-600"
            />
            الدفع عند الاستلام (Cash on Delivery)
          </label>
          <p className="mt-1 text-sm text-gray-500 arabic">
            دفع المبلغ عند استلام الطلب من قبل العميلة
          </p>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 cursor-pointer select-none">
            <input
              type="radio"
              name="payment"
              value="wallet"
              checked={paymentMethod === 'wallet'}
              onChange={() => setPaymentMethod('wallet')}
              className="w-4 h-4 rounded border-gray-500 focus:ring-primary-600"
            />
            المحافظ الإلكترونية
          </label>
          <p className="mt-1 text-sm text-gray-500 arabic">
            تحويل المبلغ لحافظة إلكترونية وإرفاق صورة إيصال التحويل
          </p>
        </div>
      </div>

      {/* Wallet Details (shown when Wallet selected) */}
      {paymentMethod === 'wallet' && (
        <div className="p-4 border rounded bg-gray-50 mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-1 arabic">
            رقم المحفظة
          </label>
          <input
            type="text"
            value={walletNumber}
            onChange={(e) => setWalletNumber(e.target.value)}
            className="w-full px-3 py-2 border rounded text-arabic"
            placeholder="رقم المحفظة (مثلاً: PayPal, Mada, رقم الحساب)"
            aria-label="Wallet number"
          />
        </div>
      )}

      {/* Receipt Upload (shown in development mode) */}
      {showReceiptPreview && receiptBase64 && (
        <div className="p-4 border rounded bg-green-50 mb-6">
          <h3 className="font-medium mb-2 arabic">
            معاينة صورة الإيصال
          </h3>
          <img
            src={receiptBase64}
            alt="Receipt preview"
            className="w-full h-48 object-cover rounded"
          />
          <p className="text-xs text-green-600 arabic">
            الصورة ستُرسل إلى Cloudflare R2 عند تأكيد الطلب (في الإنتاج)
          </p>
        </div>
      )}

      {/* Fallback: manual receipt note in development */}
      {showReceiptPreview && !receiptBase64 && (
        <p className="text-sm text-gray-500 arabic">
          يرجى رفع صورة إيصال التحويل بعد تأكيد الطلب
        </p>
      )}
    </div>
  )
}