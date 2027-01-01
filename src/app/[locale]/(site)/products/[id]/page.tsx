import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/routing'
import { pageMeta, productById, relatedProducts, type DetailPage } from '@/lib/site'
import { Breadcrumbs, SectionTitle } from '@/components/site/Shared'
import { ProductCard } from '@/components/site/ProductCard'
import { Arrow, Chevron } from '@/components/site/Icons'
import Markdown from '@/components/site/Markdown'
import ProductDetailClient from './ProductDetailClient'

export async function generateMetadata({ params }: DetailPage) {
  const { locale, id } = await params
  const item = await productById(locale, id)
  return item ? pageMeta(locale, '/products/' + id, item.name, item.summary, item.image) : { robots: { index: false } }
}

export default async function ProductDetail({ params }: DetailPage) {
  const { locale, id } = await params
  const [t, item] = await Promise.all([getTranslations('Site'), productById(locale, id)])
  if (!item) notFound()
  const groupUrl = '/products' + (item.slug ? '?category=' + item.slug : '')
  const trail = [{ label: t('home'), href: '/' }, { label: t('products'), href: '/products' }]
  if (item.categoryName && item.slug) trail.push({ label: item.categoryName, href: groupUrl })
  const related = await relatedProducts(locale, item)

  return (
    <div className="wrap detail-page">
      <Breadcrumbs links={trail} current={item.name} />
      <article className="product-detail">
        <ProductDetailClient name={item.name} images={item.images} />
        <div className="product-copy">
          {item.categoryName && <Link className="more-link" href={groupUrl}>{item.categoryName}<Chevron /></Link>}
          <h1>{item.name}</h1>
          <p className="product-summary">{item.summary}</p>
          <Link className="site-action press" href={`/contact?product=${item.id}`}>{t('ask')} <Arrow /></Link>
          {(item.description || item.features.length > 0) && <div className="detail-information">
            <h2>{t('details')}</h2>
            {item.description && <Markdown text={item.description} />}
            {item.features.length > 0 && <ul>{item.features.map(f => <li key={f}>{f}</li>)}</ul>}
          </div>}
          {item.specs.length > 0 && <div className="detail-information">
            <h2>{t('specs')}</h2><dl>{item.specs.map(({ key,value }) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
          </div>}
        </div>
      </article>
      {related.length > 0 && <section className="site-section related">
        <SectionTitle title={t('related')} action={t('viewProducts')} href="/products" />
        <div className="product-grid">{related.map(p => <ProductCard key={p.id} product={p} />)}</div>
      </section>}
    </div>
  )
}
