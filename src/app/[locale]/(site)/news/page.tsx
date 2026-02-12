import { getTranslations } from 'next-intl/server';
import NewsClient from './NewsClient';
import { Metadata } from 'next';
import { prisma } from '@/lib/prisma';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'News' });
  
  return {
    title: t('title'),
  };
}

export default async function NewsPage() {
  const settings = await prisma.siteSetting.findMany();
  const siteConfig = settings.reduce((acc, curr) => {
    acc[curr.key] = curr.value;
    return acc;
  }, {} as Record<string, string>);

  return <NewsClient siteConfig={siteConfig} />;
}
