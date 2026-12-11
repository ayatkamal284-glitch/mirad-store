/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  images: {
    // Allow external images during development; restrict in production
    unoptimized: true,
  },
  // Disable typescript checking during build for static export
  typescript: {
    // !! WARN !!
    // Dangerously allow build with TypeScript errors
    ignoreBuildErrors: true,
  },
  eslint: {
    // !! WARN !!
    // Dangerously allow build with ESLint errors
    ignoreBuildErrors: true,
  },
}

module.exports = nextConfig