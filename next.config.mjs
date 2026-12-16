/** @type {import('next').NextConfig} */
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare"

const isDev = process.env.NODE_ENV !== "production"

// في التطوير فقط: يجعل ربط D1 المحلي (wrangler) متاحاً لـ next dev.
// لا يعمل أثناء البناء أو التشغيل العادي فلا يؤثر على أحدهما.
if (isDev) {
  void initOpenNextCloudflareForDev()
}

// CSP مدروسة: تسمح بما يحتاجه Next.js والصور والأنماط المضمّنة،
// وتمنع الحقن الخارجي والإطارات والكائنات الخطرة.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "media-src 'self' https:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ")

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
]

const nextConfig = {
  // النشر على Vercel كتطبيق Next.js ديناميكي (API Routes + Server Rendering).
  // أُزيل output: "export" نهائياً؛ مسارات /api تحتاج خادماً حقيقياً.
  trailingSlash: true,
  images: {
    // صور Vercel Blob تصل عبر روابط عامة، مع دعم الصور المحلية في /public.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
    ],
  },
  eslint: {
    // Linting is run explicitly through `npm run lint`
    ignoreDuringBuilds: true,
  },
  experimental: {
    // حزم Node الحديثة لا تُمرَّر عبر webpack (undici/private fields).
    serverComponentsExternalPackages: ["@vercel/blob"],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }]
  },
}

export default nextConfig
