import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { getTranslations } from 'next-intl/server';
import { routing } from '@/i18n/routing';

import { siteOrigin } from '@/lib/site-metadata';

export async function absoluteImages(sources: (string | null | undefined)[]) {
  const origin = await siteOrigin();
  return sources.flatMap(source => {
    if (!source || !URL.canParse(source, origin)) return [];
    const url = new URL(source, origin);
    return url.protocol === 'https:' || url.protocol === 'http:' ? [url.href] : [];
  });
}

interface Detail {
  section: 'news' | 'products';
  id: number;
  title: string;
  locale: string;
  description: string;
  image?: string | null;
  article?: { publishedTime: string; modifiedTime: string; authors?: string[] };
}

export async function detailMetadata({ section, id, title, locale, description, image, article }: Detail): Promise<Metadata> {
  const origin = await siteOrigin();
  const page = (lang: string) => `${origin}/${lang}/${section}/${id}`;
  const url = page(locale);
  const images = await absoluteImages([image]);
  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: Object.fromEntries(routing.locales.map(lang => [lang, page(lang)])),
    },
    openGraph: {
      type: article ? 'article' : 'website',
      title, description, url, locale, images,
      ...article,
    },
    twitter: { card: images.length ? 'summary_large_image' : 'summary', title, description, images },
  };
}

type Props = Pick<Detail, 'section' | 'id' | 'locale' | 'title'> & { data: Record<string, unknown> };

export default async function DetailSeo({ section, id, title, locale, data }: Props) {
  const origin = await siteOrigin();
  const t = await getTranslations({ locale, namespace: 'Navbar' });
  const home = `${origin}/${locale}`;
  const list = `${home}/${section}`;
  const url = `${list}/${id}`;
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      { ...data, url, mainEntityOfPage: { '@type': 'WebPage', '@id': url } },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: t('home'), item: home },
          { '@type': 'ListItem', position: 2, name: t(section), item: list },
          { '@type': 'ListItem', position: 3, name: title, item: url },
        ],
      },
    ],
  };

  return <script nonce={(await headers()).get('x-nonce') ?? undefined} type="application/ld+json" dangerouslySetInnerHTML={{
    __html: JSON.stringify(schema).replace(/</g, '\\u003c'),
  }} />;
}
