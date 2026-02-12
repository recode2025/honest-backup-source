import { getTranslations } from 'next-intl/server';
import { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import AboutClient from '@/components/AboutClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Navbar' });
  
  return {
    title: t('about'),
  };
}

export default async function About() {
  const settings = await prisma.siteSetting.findMany();
  const siteConfig = settings.reduce((acc, curr) => {
    acc[curr.key] = curr.value;
    return acc;
  }, {} as Record<string, string>);

  return <AboutClient siteConfig={siteConfig} />;
}
