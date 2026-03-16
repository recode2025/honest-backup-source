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
    unoptimized: true,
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
        hostname: 'resor-honest.oss-cn-beijing.aliyuncs.com', // OSS domain
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.oss-cn-*.aliyuncs.com', // All OSS regions
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.dcdn.com', // DCDN domain pattern
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'cdn.*.com', // CDN domain pattern
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.cdn.com', // Alternative CDN pattern
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '3000',
        pathname: '/api/oss/proxy/**',
      },
      {
        protocol: 'http',
        hostname: '8.155.144.81',
        port: '',
        pathname: '/api/oss/proxy/**',
      },
    ],
    // Allow all domains for OSS direct access (when configured properly)
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  serverExternalPackages: ['svg-captcha', 'ali-oss'],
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
