import type { Metadata } from "next"
import { headers } from "next/headers"
import { hasLocale, NextIntlClientProvider } from "next-intl"
import { getMessages, getTranslations } from "next-intl/server"
import { notFound } from "next/navigation"
import { Toaster } from "sonner"
import { routing } from "@/i18n/routing"
import { getSiteConfig } from "@/lib/config"
import { siteOrigin } from "@/lib/site-metadata"
import { getLocalizedContent } from "@/utils/locale"
import UrlCleaner from "@/components/UrlCleaner"
import AnalyticsTracker from "@/components/AnalyticsTracker"
import { OssConfigProvider } from "@/contexts/OssConfigContext"
import "../globals.css"

type Params = Promise<{ locale: string }>

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  const t = await getTranslations({ locale, namespace: "Metadata" })
  const config = await getSiteConfig()
  const title = getLocalizedContent(config.siteTitle || config.title, locale) || "HONEST"
  const description = getLocalizedContent(config.siteDescription || config.description, locale) || t("description")
  const images = [config.logo || "/images/impeller.webp"]
  return {
    metadataBase: new URL(await siteOrigin()),
    title: { template: "%s | " + title, default: title },
    description,
    authors: [{ name: title }], creator: title, publisher: title,
    keywords: ["CNC加工", "精密制造", "高精度组件", "压铸", "机械加工", "precision machining", "CNC manufacturing", "die casting"],
    openGraph: { type: "website", locale, alternateLocale: routing.locales.filter(l => l !== locale),
      title, description, siteName: title, images },
    twitter: { card: "summary_large_image", title, description, images },
    robots: { index: !!process.env.DATABASE_URL, follow: true, googleBot: { "max-image-preview": "large" } },
  }
}

export default async function RootLayout({ children, params }: { children: React.ReactNode; params: Params }) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  const [messages, config] = await Promise.all([getMessages(), getSiteConfig()])
  const organization = {
    "@context": "https://schema.org", "@type": "Organization",
    name: getLocalizedContent(config.title, locale) || "HONEST",
    url: await siteOrigin(),
    logo: config.logo || "/icon.svg",
    description: getLocalizedContent(config.description, locale),
    contactPoint: { "@type": "ContactPoint", contactType: "customer service", email: config.email },
  }
  return (
    <html lang={locale}>
      <body className="flex min-h-dvh flex-col">
        <NextIntlClientProvider messages={messages} locale={locale}>
          <OssConfigProvider initialMode={config.oss_access_mode} domain={config.oss_domain}>
            <UrlCleaner />
            {process.env.DATABASE_URL && <AnalyticsTracker />}
            <script nonce={(await headers()).get("x-nonce") ?? undefined} type="application/ld+json" dangerouslySetInnerHTML={{
              __html: JSON.stringify(organization).replace(/</g, "\\u003c"),
            }} />
            {children}
            <Toaster theme="system" position="top-center" />
          </OssConfigProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
