import { MetadataRoute } from 'next';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://honest.ln.cn';
const locales = ['zh', 'en', 'ja'];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let products: { id: number; updatedAt: Date }[] = [];
  let news: { id: number; updatedAt: Date }[] = [];

  try {
    products = await prisma.product.findMany({
      where: { status: 'active' },
      select: { id: true, updatedAt: true },
    });

    news = await prisma.news.findMany({
      where: { status: 'published' },
      select: { id: true, updatedAt: true },
    });
  } catch (error) {
    console.error('Sitemap: Failed to fetch data from database:', error);
  }

  // Generate product URLs for all locales
  const productUrls = products.flatMap((product) =>
    locales.map(locale => ({
      url: `${baseUrl}/${locale}/products/${product.id}`,
      lastModified: product.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
      alternates: {
        languages: Object.fromEntries(
          locales.map(l => [l, `${baseUrl}/${l}/products/${product.id}`])
        ),
      },
    }))
  );

  // Generate news URLs for all locales
  const newsUrls = news.flatMap((item) =>
    locales.map(locale => ({
      url: `${baseUrl}/${locale}/news/${item.id}`,
      lastModified: item.updatedAt,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
      alternates: {
        languages: Object.fromEntries(
          locales.map(l => [l, `${baseUrl}/${l}/news/${item.id}`])
        ),
      },
    }))
  );

  // Static pages for all locales
  const staticPages = [
    { path: '', priority: 1.0, changeFrequency: 'daily' as const },
    { path: '/products', priority: 0.9, changeFrequency: 'daily' as const },
    { path: '/news', priority: 0.8, changeFrequency: 'daily' as const },
    { path: '/contact', priority: 0.7, changeFrequency: 'monthly' as const },
  ];

  const staticUrls = staticPages.flatMap(page =>
    locales.map(locale => ({
      url: `${baseUrl}/${locale}${page.path}`,
      lastModified: new Date(),
      changeFrequency: page.changeFrequency,
      priority: page.priority,
      alternates: {
        languages: Object.fromEntries(
          locales.map(l => [l, `${baseUrl}/${l}${page.path}`])
        ),
      },
    }))
  );

  // Root redirect
  const rootUrl = {
    url: baseUrl,
    lastModified: new Date(),
    changeFrequency: 'daily' as const,
    priority: 1.0,
  };

  return [rootUrl, ...staticUrls, ...productUrls, ...newsUrls];
}
