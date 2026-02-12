import { getSiteConfig } from '@/lib/config';
import HomeClient from '@/components/HomeClient';
import { getTranslations } from 'next-intl/server';
import { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Home' });
  const siteConfig = await getSiteConfig();

  const title = siteConfig?.siteTitle || t('metaTitle');
  const description = siteConfig?.siteDescription || t('metaDescription');

  return {
    title,
    description,
  };
}

export default async function Home() {
  const siteConfig = await getSiteConfig();
  
  return <HomeClient siteConfig={siteConfig} />;
}
