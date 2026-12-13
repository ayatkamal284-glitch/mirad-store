import type { BrandTheme } from "./types"

/**
 * هوية مِيرَاد — مستمدة من الشعار الرسمي (أخضر حرجي داكن)
 * مع لمسات ذهبية دافئة للعروض والتفاصيل.
 */
export const miradTheme: BrandTheme = {
  id: "mirad",
  nameAr: "مِيرَاد",
  nameEn: "Mirad",
  tagline: "استمدي جمالك من قلب الطبيعة",
  logoUrl: "/images/mirad/logo-mirad.jpg",
  fontFamily: '"Tajawal", "Noto Naskh Arabic", "Segoe UI", sans-serif',
  colors: {
    primary: {
      50: "#F1F7F3",
      100: "#DDEEE4",
      200: "#BBDCCB",
      300: "#8FC4AB",
      400: "#5FA787",
      500: "#2E7D5B",
      600: "#256A4C",
      700: "#1C543C",
      800: "#123D2B",
      900: "#0B2E1E",
      950: "#081C14",
    },
    accent: {
      50: "#FDF9EB",
      100: "#FAF0D0",
      200: "#F4E0A0",
      300: "#ECC76A",
      400: "#E2B53F",
      500: "#C99B26",
      600: "#AA7D1C",
      700: "#886117",
      800: "#6C4D14",
      900: "#583F13",
      950: "#3F2C0E",
    },
    surface: "#FAF9F5",
    ink: "#18211D",
  },
}
