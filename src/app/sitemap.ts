import { MetadataRoute } from 'next';
import { prisma } from '@/lib/prisma';

const baseUrl = 'https://honest-website.vercel.app'; // Replace with actual domain

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await prisma.product.findMany({
    select: { id: true, updatedAt: true },
  });

  const news = await prisma.news.findMany({
    select: { id: true, updatedAt: true },
  });

  const productUrls = products.map((product: { id: number; updatedAt: Date }) => ({
    url: `${baseUrl}/zh/products/${product.id}`,
    lastModified: product.updatedAt,
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }));

  const newsUrls = news.map((item: { id: number; updatedAt: Date }) => ({
    url: `${baseUrl}/zh/news/${item.id}`,
    lastModified: item.updatedAt,
    changeFrequency: 'daily' as const,
    priority: 0.7,
  }));

  return [
    {
      url: `${baseUrl}`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 1,
    },
    {
      url: `${baseUrl}/zh/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/zh/contact`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.5,
    },
    ...productUrls,
    ...newsUrls,
  ];
}
