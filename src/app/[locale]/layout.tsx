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
import { ConfigProvider, App } from "antd";
import zhCN from "antd/locale/zh_CN";
import enUS from "antd/locale/en_US";
import jaJP from "antd/locale/ja_JP";
import { getSiteConfig } from '@/lib/config';

import { getLocalizedContent } from '@/utils/locale';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const siteConfig = await getSiteConfig();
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

  return {
    metadataBase: new URL('https://www.honest.ln.cn'),
    title: {
      template: `%s | ${title}`,
      default: title,
    },
    description: getLocalizedContent(siteConfig.siteDescription, locale) || "专业的高精密组件制造商，提供CNC加工、压铸等服务",
    alternates: {
      canonical: '/',
      languages: {
        'en': '/en',
        'zh': '/zh',
        'ja': '/ja',
      },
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
                  telephone: siteConfig.phone,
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
                {children}
              </App>
            </ConfigProvider>
          </StyledComponentsRegistry>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
