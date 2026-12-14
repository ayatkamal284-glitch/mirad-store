/**
 * طباعة فاتورة الطلب وبوليصة الشحن — HTML مستقل يُفتح في نافذة جديدة.
 * يعمل في التصدير الثابت دون أي خادم.
 */

import { formatEGP } from "@/lib/shipping/egypt"
import { BRANDS } from "@/lib/brand/brand"
import { formatPhoneDisplay, readStoreContent } from "@/lib/store/settings"
import type { OrderRecord } from "@/lib/checkout/orders"
import { PAYMENT_METHOD_LABELS, orderStatusLabel } from "./order-status"
import { formatDateTimeAr } from "./order-actions"

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

function brandMeta(order?: OrderRecord) {
  return BRANDS[order?.brand_id === "dreyyoo" ? "dreyyoo" : "mirad"]
}

function brandLogoUrl(order?: OrderRecord): string {
  const logo = brandMeta(order).logoUrl
  if (typeof window === "undefined") return logo
  return `${window.location.origin}${logo}`
}

function brandSubtitle(order?: OrderRecord): string {
  return order?.brand_id === "dreyyoo"
    ? "Rooted in Nature — مشروبات عشبية وعناية صحية"
    : "جمال من قلب الطبيعة — عناية طبيعية 100%"
}

/** رقم واتساب البراند النشط من إعدادات المتجر (بدل الثابت القديم). */
function brandPhone(): string {
  return formatPhoneDisplay(readStoreContent().whatsappNumber)
}

function baseDocument(title: string, body: string): string {
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)}</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 24px;
    font-family: "Tajawal", "Segoe UI", Tahoma, Arial, sans-serif;
    color: #10241b;
    background: #fff;
    direction: rtl;
  }
  .page { max-width: 820px; margin: 0 auto; }
  .brand { display: flex; align-items: center; justify-content: space-between; gap: 16px; border-bottom: 3px solid #1c543c; padding-bottom: 14px; margin-bottom: 18px; }
  .brand-info { display: flex; align-items: center; gap: 12px; }
  .brand-logo { width: 58px; height: 58px; border-radius: 999px; object-fit: cover; border: 2px solid #c99b26; }
  .brand h1 { margin: 0; font-size: 26px; color: #0b2e1e; }
  .brand p { margin: 2px 0 0; font-size: 12px; color: #4b6357; }
  .doc-title { text-align: left; }
  .doc-title h2 { margin: 0; font-size: 18px; color: #1c543c; }
  .doc-title p { margin: 4px 0 0; font-size: 12px; color: #557064; }
  .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 16px; }
  .box { border: 1px solid #d8e5dd; border-radius: 10px; padding: 12px 14px; background: #f7fbf8; }
  .box h3 { margin: 0 0 8px; font-size: 13px; color: #1c543c; }
  .box p { margin: 3px 0; font-size: 13px; line-height: 1.7; }
  .box strong { color: #0b2e1e; }
  table { width: 100%; border-collapse: collapse; margin: 6px 0 14px; font-size: 13px; }
  th, td { border: 1px solid #d8e5dd; padding: 8px 10px; text-align: right; vertical-align: top; }
  th { background: #eaf4ee; color: #0b2e1e; font-size: 12px; }
  tfoot td { font-weight: 700; background: #f7fbf8; }
  .numeric { direction: ltr; unicode-bidi: embed; display: inline-block; }
  .totals { margin-right: auto; width: 320px; max-width: 100%; }
  .totals td { border: none; padding: 4px 0; font-size: 13px; }
  .totals tr.grand td { border-top: 2px solid #1c543c; padding-top: 8px; font-size: 16px; color: #0b2e1e; }
  .totals td.value { text-align: left; font-weight: 700; }
  .notes { border: 1px dashed #c99b26; background: #fdf9eb; border-radius: 10px; padding: 10px 14px; font-size: 13px; margin-bottom: 14px; }
  .footer { margin-top: 18px; border-top: 1px solid #d8e5dd; padding-top: 10px; font-size: 11px; color: #557064; display: flex; justify-content: space-between; gap: 10px; }
  .label-sheet { border: 3px solid #0b2e1e; border-radius: 14px; padding: 22px; }
  .label-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; border-bottom: 2px dashed #9bb7a8; padding-bottom: 14px; margin-bottom: 16px; }
  .label-order { font-size: 28px; font-weight: 800; color: #0b2e1e; letter-spacing: 1px; }
  .label-grid { display: grid; grid-template-columns: 1.4fr 1fr; gap: 14px; }
  .label-block { border: 1px solid #d8e5dd; border-radius: 10px; padding: 14px; }
  .label-block h3 { margin: 0 0 8px; font-size: 12px; color: #1c543c; letter-spacing: .4px; }
  .label-block p { margin: 4px 0; font-size: 14px; line-height: 1.8; }
  .label-big { font-size: 18px; font-weight: 800; }
  .cod { background: #fdf3d7; border: 2px solid #c99b26; border-radius: 10px; padding: 14px; text-align: center; margin-top: 14px; }
  .cod span { display: block; font-size: 12px; color: #6d5312; }
  .cod strong { display: block; font-size: 26px; color: #3b2b05; margin-top: 4px; }
  .cut { text-align: center; font-size: 11px; color: #7b8f84; border-top: 1px dashed #9bb7a8; margin-top: 18px; padding-top: 8px; }
  @page { size: A4; margin: 12mm; }
  @media print {
    body { padding: 0; }
    .no-print { display: none !important; }
  }
</style>
</head>
<body>
<div class="page">${body}</div>
</body>
</html>`
}

function openPrintWindow(title: string, body: string, autoPrint = true): boolean {
  if (typeof window === "undefined") return false
  const win = window.open("", "_blank", "width=900,height=760")
  if (!win) return false
  win.document.open()
  win.document.write(baseDocument(title, body))
  win.document.close()
  win.focus()
  if (autoPrint) {
    win.setTimeout(() => {
      try {
        win.print()
      } catch {
        // المستخدم يمكنه الطباعة يدوياً من النافذة
      }
    }, 350)
  }
  return true
}

function brandHeader(order: OrderRecord, docTitle: string, subtitle: string): string {
  const brand = brandMeta(order)
  return `<header class="brand">
    <div class="brand-info">
      <img class="brand-logo" src="${escapeHtml(brandLogoUrl(order))}" alt="شعار ${escapeHtml(brand.nameAr)}" />
      <div>
        <h1>${escapeHtml(brand.nameAr)}</h1>
        <p>${escapeHtml(brandSubtitle(order))}</p>
      </div>
    </div>
    <div class="doc-title">
      <h2>${escapeHtml(docTitle)}</h2>
      <p>${escapeHtml(subtitle)}</p>
    </div>
  </header>`
}

function itemsRows(order: OrderRecord): string {
  return (order.items ?? [])
    .map((item, index) => {
      const lineTotal =
        Number.isFinite(item.lineTotal) && item.lineTotal > 0
          ? item.lineTotal
          : (item.unitPrice ?? 0) * (item.quantity ?? 0)
      return `<tr>
        <td>${index + 1}</td>
        <td>${escapeHtml(item.name)}</td>
        <td>${escapeHtml(item.variantLabel || "—")}</td>
        <td class="numeric">${escapeHtml(item.sku || "—")}</td>
        <td class="numeric">${escapeHtml(item.quantity)}</td>
        <td class="numeric">${escapeHtml(formatEGP(item.unitPrice ?? 0))}</td>
        <td class="numeric">${escapeHtml(formatEGP(lineTotal))}</td>
      </tr>`
    })
    .join("")
}

/** طباعة فاتورة كاملة بالعميلة والأصناف والإجماليات. */
export function printOrderInvoice(order: OrderRecord): boolean {
  const address = [order.province, order.city, order.address_detail]
    .filter(Boolean)
    .join(" — ")
  const couponLine = order.coupon_code
    ? `<p>كوبون الخصم: <strong class="numeric">${escapeHtml(order.coupon_code)}</strong></p>`
    : ""
  const notesLine = order.notes_ar
    ? `<div class="notes"><strong>ملاحظات العميلة:</strong> ${escapeHtml(order.notes_ar)}</div>`
    : ""
  const receiptLine = order.receipt_data_url
    ? `<p>إيصال التحويل: <strong>مرفق</strong></p>`
    : ""

  const body = `
    ${brandHeader(order, "فاتورة طلب", `رقم الطلب: ${order.order_number}`)}
    <div class="meta-grid">
      <section class="box">
        <h3>بيانات العميلة</h3>
        <p>الاسم: <strong>${escapeHtml(order.customer_name_ar)}</strong></p>
        <p>الهاتف: <strong class="numeric">${escapeHtml(order.customer_phone || "—")}</strong></p>
        <p>البريد: <strong class="numeric">${escapeHtml(order.customer_email || "—")}</strong></p>
      </section>
      <section class="box">
        <h3>الطلب والشحن</h3>
        <p>التاريخ: ${escapeHtml(formatDateTimeAr(order.created_at))}</p>
        <p>الحالة: <strong>${escapeHtml(orderStatusLabel(order.status))}</strong></p>
        <p>الدفع: <strong>${escapeHtml(PAYMENT_METHOD_LABELS[order.payment_method])}</strong></p>
        <p>العنوان: ${escapeHtml(address || "—")}</p>
      </section>
    </div>
    <table>
      <thead>
        <tr>
          <th style="width:36px">#</th>
          <th>الصنف</th>
          <th>الوزن/الخيار</th>
          <th>SKU</th>
          <th>الكمية</th>
          <th>سعر الوحدة</th>
          <th>الإجمالي</th>
        </tr>
      </thead>
      <tbody>${itemsRows(order) || '<tr><td colspan="7">لا توجد أصناف</td></tr>'}</tbody>
    </table>
    <table class="totals">
      <tbody>
        <tr><td>المجموع الفرعي</td><td class="value numeric">${escapeHtml(formatEGP(order.subtotal))}</td></tr>
        <tr><td>الخصم</td><td class="value numeric">${escapeHtml(formatEGP(order.discount_amount))}</td></tr>
        <tr><td>الشحن</td><td class="value numeric">${escapeHtml(order.shipping_amount === 0 ? "مجاني" : formatEGP(order.shipping_amount))}</td></tr>
        <tr class="grand"><td>الإجمالي</td><td class="value numeric">${escapeHtml(formatEGP(order.total_amount))}</td></tr>
      </tbody>
    </table>
    ${couponLine ? `<section class="box">${couponLine}${receiptLine}</section>` : receiptLine ? `<section class="box">${receiptLine}</section>` : ""}
    ${notesLine}
    <footer class="footer">
      <span>${escapeHtml(brandMeta(order).nameAr)}${order.brand_id === "dreyyoo" ? " — مشروبات عشبية وعناية صحية" : " — متجر المنتجات الطبيعية"}</span>
      <span class="numeric">واتساب: ${escapeHtml(brandPhone())}</span>
      <span class="numeric">${escapeHtml(order.order_number)}</span>
    </footer>`

  return openPrintWindow(`فاتورة ${order.order_number}`, body)
}

/** طباعة بوليصة شحن مختصرة للصق على الطرد. */
export function printShippingLabel(order: OrderRecord): boolean {
  const address = [order.province, order.city, order.address_detail]
    .filter(Boolean)
    .join(" — ")
  const codAmount = order.payment_method === "cash_on_delivery" ? order.total_amount : 0
  const itemsCount = (order.items ?? []).reduce(
    (sum, item) => sum + (item.quantity ?? 0),
    0,
  )

  const body = `
    <div class="label-sheet">
      <div class="label-head">
        <div style="display:flex;align-items:center;gap:12px">
          <img class="brand-logo" src="${escapeHtml(brandLogoUrl(order))}" alt="شعار ${escapeHtml(brandMeta(order).nameAr)}" />
          <div>
            <h1 style="margin:0;font-size:24px;color:#0b2e1e">${escapeHtml(brandMeta(order).nameAr)}</h1>
            <p style="margin:2px 0 0;font-size:12px;color:#4b6357">بوليصة شحن — مصر</p>
          </div>
        </div>
        <div style="text-align:left">
          <div class="label-order numeric">${escapeHtml(order.order_number)}</div>
          <div style="font-size:12px;color:#557064">${escapeHtml(formatDateTimeAr(order.created_at))}</div>
        </div>
      </div>
      <div class="label-grid">
        <section class="label-block">
          <h3>المُرسَل إليه</h3>
          <p class="label-big">${escapeHtml(order.customer_name_ar)}</p>
          <p class="numeric" style="font-size:17px;font-weight:700">${escapeHtml(order.customer_phone || "—")}</p>
          <p>${escapeHtml(order.province || "—")} — ${escapeHtml(order.city || "—")}</p>
          <p>${escapeHtml(order.address_detail || "—")}</p>
        </section>
        <section class="label-block">
          <h3>تفاصيل الطرد</h3>
          <p>عدد القطع: <strong class="numeric">${escapeHtml(itemsCount)}</strong></p>
          <p>عدد البنود: <strong class="numeric">${escapeHtml((order.items ?? []).length)}</strong></p>
          <p>طريقة الدفع: <strong>${escapeHtml(PAYMENT_METHOD_LABELS[order.payment_method])}</strong></p>
          <p>إجمالي الطلب: <strong class="numeric">${escapeHtml(formatEGP(order.total_amount))}</strong></p>
        </section>
      </div>
      ${
        codAmount > 0
          ? `<div class="cod"><span>المبلغ المطلوب تحصيله عند الاستلام (COD)</span><strong class="numeric">${escapeHtml(formatEGP(codAmount))}</strong></div>`
          : `<div class="cod" style="background:#eaf4ee;border-color:#1c543c"><span>مدفوع مسبقاً / محفظة إلكترونية</span><strong style="font-size:18px">لا يوجد تحصيل نقدي</strong></div>`
      }
      ${
        order.notes_ar
          ? `<div class="notes" style="margin-top:14px"><strong>ملاحظات:</strong> ${escapeHtml(order.notes_ar)}</div>`
          : ""
      }
      <div class="cut">— قص هنا —</div>
      <footer class="footer" style="border-top:none;margin-top:6px">
        <span>المرسل: ${escapeHtml(brandMeta(order).nameAr)} — للتواصل</span>
        <span class="numeric">${escapeHtml(brandPhone())}</span>
      </footer>
    </div>`

  return openPrintWindow(`بوليصة ${order.order_number}`, body)
}
