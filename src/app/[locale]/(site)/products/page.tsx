import { getTranslations } from 'next-intl/server';
import ProductsClient from './ProductsClient';
import { Metadata } from 'next';
import { prisma } from '@/lib/prisma';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Products' });
  
  return {
    title: t('title'),
  };
}

export default async function ProductsPage() {
  const settings = await prisma.siteSetting.findMany();
  const siteConfig = settings.reduce((acc, curr) => {
    acc[curr.key] = curr.value;
    return acc;
  }, {} as Record<string, string>);

  return <ProductsClient siteConfig={siteConfig} />;
}
