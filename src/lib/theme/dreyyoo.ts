import type { BrandTheme } from "./types"

/**
 * هوية DrEyYoO — مستخرجة من شعار «DR;EYYOO — ROOTED IN NATURE»:
 * أخضر عشبي أساسي (#2E9E44) بدرجة داكنة للتباين (#1F7A33)،
 * لمسة أصفر/ذهبي (#F4B41A)، وخلفية كريمية فاتحة (#F7F6F0).
 *
 * لا تُستخدم هذه الهوية في إطلاق مِيرَاد، وثيم مِيرَاد يبقى مستقلاً تماماً.
 */
export const dreyyooTheme: BrandTheme = {
  id: "dreyyoo",
  nameAr: "DrEyYoO",
  nameEn: "DrEyYoO",
  tagline: "Rooted in Nature — متجذّر في الطبيعة",
  logoUrl: "/images/dreyyoo/logo-dreyyoo.jpeg",
  fontFamily: '"Tajawal", "Noto Naskh Arabic", "Segoe UI", sans-serif',
  colors: {
    // الأخضر العشبي المستخرج من اللوجو — 500 = #2E9E44 و700 = #1F7A33
    primary: {
      50: "#F0F9F1",
      100: "#DCF1DF",
      200: "#BBE3C1",
      300: "#8DCD97",
      400: "#5AB268",
      500: "#2E9E44",
      600: "#268C3B",
      700: "#1F7A33",
      800: "#175C28",
      900: "#11441F",
      950: "#0A2A13",
    },
    // الأصفر/الذهبي المستخرج من ورق اللوجو — 500 = #F4B41A
    accent: {
      50: "#FEF9E8",
      100: "#FDF1C7",
      200: "#FAE28D",
      300: "#F7D055",
      400: "#F5C02B",
      500: "#F4B41A",
      600: "#D9970F",
      700: "#B2760C",
      800: "#8C5A0D",
      900: "#73490F",
      950: "#432904",
    },
    surface: "#F7F6F0",
    ink: "#1B241C",
  },
}
