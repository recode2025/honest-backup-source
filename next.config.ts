import type { NextConfig } from "next";
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  /* config options here */
  output: "standalone",
  // Trigger rebuild to pick up new Prisma Client
  reactCompiler: true,
  compress: true, // Enable gzip compression
  poweredByHeader: false, // Disable x-powered-by header for security
  images: {
    formats: ['image/avif', 'image/webp'], // Use modern formats
    minimumCacheTTL: 60 * 60 * 24, // Cache images for 24 hours
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'honest-website.oss-cn-hongkong.aliyuncs.com', // OSS domain
        port: '',
        pathname: '/**',
      },
    ],
  },
  serverExternalPackages: ['svg-captcha'],
  async headers() {
    return [
      {
        source: '/:all*(svg|jpg|png)',
        locale: false,
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/_next/image(.*)',
        locale: false,
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
