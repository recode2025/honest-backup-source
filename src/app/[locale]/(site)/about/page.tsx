import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { getSiteConfig } from '@/lib/config';
import { pageMetadata } from '@/lib/site-metadata';
import { getLocalizedContent } from '@/utils/locale';
import About from '@/components/AboutClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const [t, config] = await Promise.all([getTranslations({ locale }), getSiteConfig()]);
  return pageMetadata(locale, '/about',
    getLocalizedContent(config.about_page_title, locale) || t('Navbar.about'),
    getLocalizedContent(config.about_page_subtitle, locale) || t('Footer.aboutDesc'));
}

export default async function AboutPage() {
  return <About siteConfig={await getSiteConfig()} />;
}
