import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts')
const config: NextConfig = {
  output: 'standalone',
  // Parent directories on a shared host may have their own lockfiles.
  turbopack: { root: __dirname },
  outputFileTracingRoot: __dirname,
  devIndicators: false,
  poweredByHeader: false,
  outputFileTracingExcludes: {
    '/*': ['./build/release/**/*', './.local/**/*', './.env*', './postgres_data/**/*', './public/uploads/**/*', './.npm-cache/**/*'],
  },
  images: {
    formats: ['image/webp'],
    qualities: [75, 88],
    minimumCacheTTL: 86400,
  },
  serverExternalPackages: ['svg-captcha', 'ali-oss', 'sharp'],
  async headers() {
    return [
      { source: '/media/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
      { source: '/:path*', headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      ] },
    ]
  },
}

export default withNextIntl(config)
