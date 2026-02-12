import { getTranslations } from 'next-intl/server';
import ContactClient from './ContactClient';
import { Metadata } from 'next';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Contact' });
  
  return {
    title: t('title'),
  };
}

export default async function ContactPage() {
  const settings = await prisma.siteSetting.findMany();
  const siteConfig = settings.reduce((acc, curr) => {
    acc[curr.key] = curr.value;
    return acc;
  }, {} as Record<string, string>);

  return <ContactClient siteConfig={siteConfig} />;
}
