/**
 * حالة بوابة اختيار البراند في لوحة التحكم (جلسة التبويب فقط).
 * بعد الدخول تختار المشرفة البراند مرة واحدة، وزر «البوابة» يعيد فتحها.
 */

export const ADMIN_GATEWAY_CONFIRMED_KEY = "mirad_admin_gateway_confirmed"
export const ADMIN_GATEWAY_EVENT = "mirad:admin-gateway"

export function isAdminGatewayConfirmed(): boolean {
  if (typeof window === "undefined") return true
  try {
    return window.sessionStorage.getItem(ADMIN_GATEWAY_CONFIRMED_KEY) === "1"
  } catch {
    return true
  }
}

/** تأكيد الاختيار وإغلاق البوابة. */
export function confirmAdminGateway(): void {
  if (typeof window === "undefined") return
  try {
    window.sessionStorage.setItem(ADMIN_GATEWAY_CONFIRMED_KEY, "1")
  } catch {
    // تجاهل
  }
  window.dispatchEvent(new Event(ADMIN_GATEWAY_EVENT))
}

/** إعادة فتح البوابة لاختيار البراند الآخر. */
export function reopenAdminGateway(): void {
  if (typeof window === "undefined") return
  try {
    window.sessionStorage.removeItem(ADMIN_GATEWAY_CONFIRMED_KEY)
  } catch {
    // تجاهل
  }
  window.dispatchEvent(new Event(ADMIN_GATEWAY_EVENT))
}

/** مسح صامت بعد الدخول أو الخروج حتى تظهر البوابة في الدخول التالي. */
export function resetAdminGateway(): void {
  if (typeof window === "undefined") return
  try {
    window.sessionStorage.removeItem(ADMIN_GATEWAY_CONFIRMED_KEY)
  } catch {
    // تجاهل
  }
}
