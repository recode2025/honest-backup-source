import type { NextConfig } from "next"
import createNextIntlPlugin from "next-intl/plugin"

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts")

const nextConfig: NextConfig = {
  devIndicators: false,
  experimental: { cpus: 1, webpackMemoryOptimizations: true },
  onDemandEntries: { maxInactiveAge: 20_000, pagesBufferLength: 2 },
  outputFileTracingRoot: process.cwd(),
  outputFileTracingIncludes: {
    "/**": ["./node_modules/.prisma/client/*.node", "./node_modules/.prisma/client/schema.prisma"],
  },
  outputFileTracingExcludes: {
    "/**": ["./.env*", "./.private/**/*", "./postgres_data/**/*", "./public/uploads/**/*", "./dist/**/*"],
  },
  output: "standalone",
  // Keep the extra compiler pass out of the local hot-reload cycle.
  reactCompiler: process.env.NODE_ENV === "production",
  compress: true,
  poweredByHeader: false,
  images: { unoptimized: true, dangerouslyAllowSVG: false },
  serverExternalPackages: ["svg-captcha", "ali-oss", "nodemailer"],
  async headers() {
    const noStore = [{ key: "Cache-Control", value: "private, no-store" }]
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
        ],
      },
      { source: "/manager/:path*", headers: [...noStore, { key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/api/:path*", headers: noStore },
      {
        source: "/uploads/:path*",
        headers: [{ key: "Content-Security-Policy", value: "default-src 'none'; sandbox" }],
      },
    ]
  },
}

export default withNextIntl(nextConfig)
