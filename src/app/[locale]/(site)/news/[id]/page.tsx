import { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import NewsDetailClient from './NewsDetailClient';
import { notFound } from 'next/navigation';
import { getLocalizedContent } from '@/utils/locale';

// Force dynamic rendering because we access params and database
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.honest.ln.cn';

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
  const summary = news.summary ? getLocalizedContent(news.summary as any, locale) : '';
  const description = summary || getLocalizedContent(news.content as any, locale).slice(0, 160);

  const newsUrl = `${baseUrl}/${locale}/news/${id}`;
  const imageUrl = news.image || `${baseUrl}/default-news.jpg`;

  return {
    title,
    description,
    alternates: {
      canonical: newsUrl,
      languages: {
        'en': `${baseUrl}/en/news/${id}`,
        'zh': `${baseUrl}/zh/news/${id}`,
        'ja': `${baseUrl}/ja/news/${id}`,
      },
    },
    openGraph: {
      type: 'article',
      locale: locale,
      url: newsUrl,
      title,
      description,
      publishedTime: news.date.toISOString(),
      modifiedTime: news.updatedAt.toISOString(),
      authors: [news.author || 'Admin'],
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [imageUrl],
    },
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
