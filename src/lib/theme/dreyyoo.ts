import type { BrandTheme } from "./types"

/**
 * هوية DrEyYoO — جاهزة للتبديل لاحقاً.
 * ملاحظة: لا توجد صور منتجات/باكدجات/خدمات لـ DrEyYoO حالياً؛
 * تُرفع لاحقاً عبر لوحة التحكم إلى R2. لا تُستخدم هذه الهوية في إطلاق مِيرَاد.
 */
export const dreyyooTheme: BrandTheme = {
  id: "dreyyoo",
  nameAr: "دريو",
  nameEn: "DrEyYoO",
  tagline: "هويتك تبدأ من التفاصيل",
  logoUrl: "/images/dreyyoo/logo-dreyyoo.svg",
  fontFamily: '"Tajawal", "Noto Naskh Arabic", "Segoe UI", sans-serif',
  colors: {
    primary: {
      50: "#F5F3FF",
      100: "#EDE9FE",
      200: "#DDD6FE",
      300: "#C4B5FD",
      400: "#A78BFA",
      500: "#8B5CF6",
      600: "#7C3AED",
      700: "#6D28D9",
      800: "#5B21B6",
      900: "#4C1D95",
      950: "#3B0764",
    },
    accent: {
      50: "#FFF1F2",
      100: "#FFE4E6",
      200: "#FECDD3",
      300: "#FDA4AF",
      400: "#FB7185",
      500: "#F43F5E",
      600: "#E11D48",
      700: "#BE123C",
      800: "#9F1239",
      900: "#881337",
      950: "#4C0519",
    },
    surface: "#FAFAF9",
    ink: "#1C1917",
  },
}
