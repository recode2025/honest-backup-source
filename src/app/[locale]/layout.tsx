import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import type { Metadata } from "next";
import "../globals.css";
import UrlCleaner from "@/components/UrlCleaner";
import StyledComponentsRegistry from "@/lib/AntdRegistry";
import AppProgressBar from "@/components/ProgressBar";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import ErrorBoundary from "@/components/ErrorBoundary";
import { OssConfigProvider } from "@/contexts/OssConfigContext";
import { ConfigProvider, App } from "antd";
import zhCN from "antd/locale/zh_CN";
import enUS from "antd/locale/en_US";
import jaJP from "antd/locale/ja_JP";
import { getSiteConfig } from '@/lib/config';

import { getLocalizedContent } from '@/utils/locale';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const siteConfig = await getSiteConfig();
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.honest.ln.cn';

  // Get localized site title if available, otherwise fallback
  const rawTitle = siteConfig.siteTitle || siteConfig.title || "Precision Components | 高精密组件制造";
  // Parse JSON if needed, ensuring we don't display raw JSON
  let title = getLocalizedContent(rawTitle, locale);
  if (title.trim().startsWith('{') || title.trim().startsWith('"')) {
    // If parsing failed and it still looks like JSON, fallback to a default or clean string
    try {
        const parsed = JSON.parse(title);
        title = (typeof parsed === 'object' && parsed !== null) ? (parsed[locale] || parsed['en'] || parsed['zh'] || '') : title;
    } catch (error) {
        console.error(error);
        title = "Precision Components";
    }
  }

  const description = getLocalizedContent(siteConfig.siteDescription, locale) || "专业的高精密组件制造商，提供CNC加工、压铸等服务";
  const siteName = title;

  return {
    metadataBase: new URL(baseUrl),
    title: {
      template: `%s | ${title}`,
      default: title,
    },
    description,
    keywords: ['CNC加工', '精密制造', '高精度组件', '压铸', '机械加工', 'precision machining', 'CNC manufacturing', 'die casting'],
    authors: [{ name: siteName }],
    creator: siteName,
    publisher: siteName,
    alternates: {
      canonical: `/${locale}`,
      languages: {
        'en': '/en',
        'zh': '/zh',
        'ja': '/ja',
      },
    },
    openGraph: {
      type: 'website',
      locale: locale,
      alternateLocale: ['en', 'zh', 'ja'].filter(l => l !== locale),
      url: baseUrl,
      title,
      description,
      siteName,
      images: [
        {
          url: siteConfig.logo || `${baseUrl}/logo.png`,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [siteConfig.logo || `${baseUrl}/logo.png`],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    verification: {
      // Add your verification codes here when available
      // google: 'your-google-verification-code',
      // yandex: 'your-yandex-verification-code',
      // bing: 'your-bing-verification-code',
    },
  };
}

export default async function RootLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  // Ensure that the incoming `locale` is valid
  // @ts-expect-error valid locale check
  if (!routing.locales.includes(locale)) {
    notFound();
  }

  // Providing all messages to the client
  // side is the easiest way to get started
  const messages = await getMessages();
  const siteConfig = await getSiteConfig();

  return (
    <html lang={locale}>
      <head>
        <meta charSet="utf-8" />
      </head>
      <body
        className={`antialiased flex flex-col min-h-[100dvh] bg-gray-50`}
      >
        <NextIntlClientProvider messages={messages}>
          <OssConfigProvider>
            <UrlCleaner />
            <AnalyticsTracker />
            <AppProgressBar />
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{
                __html: JSON.stringify({
                  '@context': 'https://schema.org',
                  '@type': 'Organization',
                  name: siteConfig.title || 'Precision Components',
                  url: 'https://honest-website.vercel.app',
                  logo: siteConfig.logo || 'https://honest-website.vercel.app/logo.png',
                  description: siteConfig.description,
                  contactPoint: {
                    '@type': 'ContactPoint',
                    contactType: 'customer service',
                    email: siteConfig.email,
                  },
                }),
              }}
            />
            <StyledComponentsRegistry>
              <ConfigProvider
                locale={locale === 'zh' ? zhCN : locale === 'ja' ? jaJP : enUS}
                theme={{
                  token: {
                    colorPrimary: siteConfig.theme_primary_color || '#1677ff',
                    borderRadius: 4,
                  },
                }}
              >
                <App>
                  <ErrorBoundary>
                    {children}
                  </ErrorBoundary>
                </App>
              </ConfigProvider>
            </StyledComponentsRegistry>
          </OssConfigProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
