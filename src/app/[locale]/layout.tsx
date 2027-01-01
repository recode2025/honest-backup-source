import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { routing } from '@/i18n/routing'
import DesignProvider from '@/components/DesignProvider'
import AnalyticsTracker from '@/components/AnalyticsTracker'
import { siteInfo, type LocalePage } from '@/lib/site'
import '../globals.css'
import './site.css'
import './immersion.css'

export const dynamic = 'force-dynamic'

export default async function RootLayout({ children, params }: LocalePage & { children: React.ReactNode }) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  const info = await siteInfo(locale)
  const org = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: info.company,
    url: info.url,
    logo: new URL(info.logo, info.url).href,
    description: info.description,
    address: info.address,
    contactPoint: { '@type': 'ContactPoint', contactType: 'sales', email: info.email, telephone: info.phone },
  }
  return (
    <html lang={locale === 'zh' ? 'zh-CN' : locale}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org).replace(/</g, '\\u003c') }} />
        <NextIntlClientProvider>
          <DesignProvider locale={locale} accent={info.accent}>
            <AnalyticsTracker />
            {children}
          </DesignProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
