import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import CatalogLoading from '@/components/CatalogLoading';
import type { Metadata } from 'next';
import { getSiteConfig } from '@/lib/config';
import { pageMetadata } from '@/lib/site-metadata';
import { getCategories, getProducts } from '@/lib/catalog';
import PageHeader from '@/components/PageHeader';
import { excerpt, textOf } from '@/components/catalog-content';
import ProductsClient from './ProductsClient';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Products' });
  return pageMetadata(locale, '/products', t('title'), t('subtitle'));
}

export default function ProductsPage(props: Props) {
  return <Suspense fallback={<CatalogLoading />}><ProductList {...props} /></Suspense>;
}

async function ProductList({ params }: Props) {
  const { locale } = await params;
  const [t, config, products, categories] = await Promise.all([
    getTranslations({ locale, namespace: 'Products' }),
    getSiteConfig(),
    getProducts(),
    getCategories(),
  ]);

  return (
    <>
      <PageHeader section="products" title={t('title')} subtitle={t('subtitle')} backgroundImage={config.hero_products_bg} />
      <ProductsClient
        products={products.map(item => ({
          id: item.id,
          name: textOf(item.name, locale),
          summary: excerpt(textOf(item.summary, locale) || textOf(item.description, locale)),
          image: item.image || item.images?.[0],
          category: textOf(item.categoryRel?.name, locale) || (item.category !== 'Uncategorized' ? item.category : ''),
          categoryId: item.categoryId,
        }))}
        categories={categories.map(({ id, name, parentId }) => ({ id, name: textOf(name, locale), parentId }))}
      />
    </>
  );
}
