/** @type {import('next').NextConfig} */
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
}

export default nextConfig
