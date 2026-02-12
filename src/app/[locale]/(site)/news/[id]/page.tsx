import { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import NewsDetailClient from './NewsDetailClient';
import { notFound } from 'next/navigation';
import { getLocalizedContent } from '@/utils/locale';

// Force dynamic rendering because we access params and database
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  const news = await prisma.news.findUnique({
    where: { id: Number(id) },
  });

  if (!news) {
    return {
      title: 'News Not Found',
    };
  }

  // Cast Json to compatible type for getLocalizedContent
  const title = getLocalizedContent(news.title as any, locale);

  return {
    title,
  };
}

export default async function NewsDetailPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { id } = await params;
  const news = await prisma.news.findUnique({
    where: { id: Number(id) },
  });

  if (!news) {
    notFound();
  }

  return <NewsDetailClient news={news} />;
}
