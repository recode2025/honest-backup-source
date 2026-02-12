import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin/', '/manager/'],
    },
    sitemap: 'https://honest-website.vercel.app/sitemap.xml', // Replace with actual domain
  };
}
