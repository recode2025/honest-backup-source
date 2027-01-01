import { getTranslations } from 'next-intl/server'
import { getSiteConfig } from '@/lib/config'
import { categories, products, sectionMeta, type LocalePage } from '@/lib/site'
import { PageIntro, QuoteBanner } from '@/components/site/Shared'
import ProductsClient from './ProductsClient'

export const generateMetadata = sectionMeta('products')

export default async function Products({ params }: LocalePage) {
  const { locale } = await params
  const [t, config, items, groups] = await Promise.all([
    getTranslations('Site'), getSiteConfig(), products(locale), categories(locale),
  ])
  return <>
    <PageIntro title={t('products')} intro={t('productsIntro')} image={config.hero_products_bg} />
    <ProductsClient products={items} categories={groups} />
    <QuoteBanner />
  </>
}
